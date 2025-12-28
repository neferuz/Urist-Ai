#!/usr/bin/env python3
"""
Загрузка законов с исправлением JSON комментариев
"""
import os
import sys
import json
import re
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from load_from_json import load_laws_from_json, build_content_from_json, parse_date
from load_from_txt import load_law_from_txt
from database import SessionLocal, Law, init_db
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def remove_json_comments(text):
    """Удаляет комментарии из JSON текста"""
    # Удаляем однострочные комментарии //
    text = re.sub(r'//.*?$', '', text, flags=re.MULTILINE)
    # Удаляем многострочные комментарии /* */
    text = re.sub(r'/\*.*?\*/', '', text, flags=re.DOTALL)
    # Удаляем trailing commas перед закрывающими скобками/фигурными скобками
    text = re.sub(r',(\s*[}\]])', r'\1', text)
    return text

def load_json_with_fix(json_path):
    """Загружает JSON файл, исправляя комментарии"""
    db = SessionLocal()
    try:
        with open(json_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Удаляем комментарии
        content = remove_json_comments(content)
        
        # Парсим JSON
        try:
            data = json.loads(content)
        except json.JSONDecodeError as e:
            logger.error(f"JSON ошибка после удаления комментариев: {e}")
            logger.error(f"Позиция: строка {e.lineno}, колонка {e.colno}")
            # Показываем контекст ошибки
            lines = content.split('\n')
            if e.lineno <= len(lines):
                logger.error(f"Строка с ошибкой: {lines[e.lineno - 1]}")
            return False
        
        # Если это массив
        if isinstance(data, list):
            laws_data = data
        else:
            laws_data = [data]
        
        loaded_count = 0
        for law_data in laws_data:
            if not law_data or not isinstance(law_data, dict):
                continue
            
            title = law_data.get('title', 'Документ')
            logger.info(f"Loading: {title[:60]}...")
            
            # Генерируем ID
            lex_uz_id = str(abs(hash(title)))
            
            # Проверяем существование
            existing = db.query(Law).filter(Law.lex_uz_id == lex_uz_id).first()
            if existing:
                db.delete(existing)
                db.commit()
            
            # Строим content
            full_content = build_content_from_json(law_data)
            
            # Ограничиваем размер content
            if len(full_content) > 20000:
                first_part = full_content[:15000]
                last_part = full_content[-5000:]
                skipped = len(full_content) - 20000
                full_content = first_part + f"\n\n... [пропущено {skipped} символов] ...\n\n" + last_part
            
            # Ограничиваем title
            if len(title) > 500:
                title = title[:500]
            
            # Тип документа
            doc_type = law_data.get('document_type')
            if not doc_type:
                title_lower = title.lower()
                if 'конституция' in title_lower:
                    doc_type = 'Конституция'
                elif 'кодекс' in title_lower:
                    doc_type = 'Кодекс'
                else:
                    doc_type = 'Закон'
            
            # Даты
            adoption_date = parse_date(law_data.get('date', '') or law_data.get('adoption_date', ''))
            effective_date = parse_date(law_data.get('entry_into_force', ''))
            
            # Номер документа
            doc_number = law_data.get('document_number') or law_data.get('number')
            
            # URL
            url = law_data.get('url') or f"https://lex.uz/docs/{lex_uz_id}"
            
            # Создаем закон
            law = Law(
                id=lex_uz_id,
                document_number=doc_number,
                document_type=doc_type,
                title=title,
                content=full_content,
                status=law_data.get('status', 'Amaldagi'),
                adoption_date=adoption_date,
                effective_date=effective_date,
                url=url,
                lex_uz_id=lex_uz_id
            )
            
            db.add(law)
            db.commit()
            loaded_count += 1
            logger.info(f"✓ Loaded: {title[:60]}")
        
        return loaded_count > 0
    except Exception as e:
        logger.error(f"Error: {e}", exc_info=True)
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
    
    project_root = Path(__file__).resolve().parents[1]
    
    logger.info("=" * 60)
    logger.info("ЗАГРУЗКА ВСЕХ ЗАКОНОВ (С ИСПРАВЛЕНИЕМ JSON)")
    logger.info("=" * 60)
    
    # Очищаем базу
    db = SessionLocal()
    db.query(Law).delete()
    db.commit()
    db.close()
    logger.info("✓ База данных очищена")
    
    files_to_load = [
        ("BaseUzb.json", "Конституция"),
        ("2.json", "Гражданский кодекс"),
        ("sss.txt", "Кодекс об административной ответственности (краткая версия)"),
        ("zakon.txt", "Кодекс об административной ответственности (полная версия)"),
    ]
    
    loaded_count = 0
    failed_count = 0
    
    for filename, description in files_to_load:
        file_path = project_root / filename
        
        logger.info(f"\n📄 Загрузка: {description} ({filename})")
        
        try:
            if filename.endswith('.json'):
                success = load_json_with_fix(str(file_path))
            elif filename.endswith('.txt'):
                success = load_law_from_txt(str(file_path))
            else:
                success = False
            
            if success:
                logger.info(f"✓ Успешно загружено: {description}")
                loaded_count += 1
            else:
                logger.error(f"✗ Ошибка при загрузке: {description}")
                failed_count += 1
        except Exception as e:
            logger.error(f"✗ Ошибка: {e}")
            failed_count += 1
    
    logger.info("\n" + "=" * 60)
    logger.info("ИТОГИ ЗАГРУЗКИ:")
    logger.info("=" * 60)
    logger.info(f"✓ Успешно загружено: {loaded_count}")
    logger.info(f"✗ Ошибок: {failed_count}")
    logger.info("=" * 60)
    
    # Показываем что в базе
    db = SessionLocal()
    laws = db.query(Law).all()
    logger.info(f"\n📊 Всего законов в базе данных: {len(laws)}")
    for i, law in enumerate(laws, 1):
        logger.info(f"   {i}. {law.document_type}: {law.title[:60]}...")
    db.close()
    
    logger.info("\n" + "=" * 60)
    logger.info("✅ AI теперь будет использовать все эти законы!")
    logger.info("=" * 60)

