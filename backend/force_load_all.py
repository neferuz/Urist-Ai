#!/usr/bin/env python3
"""
Принудительная загрузка всех законов из файлов
Использует данные напрямую из read_file если файлы не сохранены на диск
"""
import os
import sys
import json
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))

from load_from_json import load_laws_from_json, build_content_from_json, parse_date
from load_from_txt import load_law_from_txt, parse_text_law
from database import SessionLocal, Law, init_db
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

init_db()

def load_from_json_data(json_data, law_id=None):
    """Загружает закон напрямую из JSON данных"""
    db = SessionLocal()
    try:
        # Если это массив
        if isinstance(json_data, list):
            laws_data = json_data
        else:
            laws_data = [json_data]
        
        loaded_count = 0
        for law_data in laws_data:
            if not law_data or not isinstance(law_data, dict):
                continue
            
            title = law_data.get('title', 'Документ')
            logger.info(f"Loading: {title[:60]}...")
            
            # Генерируем ID
            current_id = law_id or law_data.get('id') or law_data.get('lex_uz_id') or str(abs(hash(title)))
            
            # Проверяем существование
            existing = db.query(Law).filter(Law.id == current_id).first()
            if existing:
                db.delete(existing)
                db.commit()
            
            # Строим content
            full_content = build_content_from_json(law_data)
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
            url = law_data.get('url') or f"https://lex.uz/docs/{current_id}"
            
            # Создаем закон
            law = Law(
                id=current_id,
                document_number=doc_number,
                document_type=doc_type,
                title=title,
                content=full_content,
                status=law_data.get('status', 'Amaldagi'),
                adoption_date=adoption_date,
                effective_date=effective_date,
                url=url,
                lex_uz_id=law_data.get('lex_uz_id') or current_id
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

def load_from_txt_content(txt_content, law_id=None):
    """Загружает закон напрямую из текстового содержимого"""
    db = SessionLocal()
    try:
        law_data = parse_text_law(txt_content)
        title = law_data['title']
        logger.info(f"Loading: {title[:60]}...")
        
        # Генерируем ID
        current_id = law_id or str(abs(hash(title)))
        
        # Проверяем существование
        existing = db.query(Law).filter(Law.id == current_id).first()
        if existing:
            db.delete(existing)
            db.commit()
        
        # Ограничиваем content
        content = law_data['content']
        if len(content) > 20000:
            first_part = content[:15000]
            last_part = content[-5000:]
            skipped = len(content) - 20000
            content = first_part + f"\n\n... [пропущено {skipped} символов] ...\n\n" + last_part
        
        # Ограничиваем title
        if len(title) > 500:
            title = title[:500]
        
        # Создаем закон
        law = Law(
            id=current_id,
            document_number=None,
            document_type=law_data['document_type'],
            title=title,
            content=content,
            status='Amaldagi',
            adoption_date=None,
            effective_date=None,
            url=f"https://lex.uz/docs/{current_id}",
            lex_uz_id=current_id
        )
        
        db.add(law)
        db.commit()
        logger.info(f"✓ Loaded: {title[:60]}")
        return True
    except Exception as e:
        logger.error(f"Error: {e}", exc_info=True)
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    
    logger.info("=" * 60)
    logger.info("ПРИНУДИТЕЛЬНАЯ ЗАГРУЗКА ВСЕХ ЗАКОНОВ")
    logger.info("=" * 60)
    
    # Загружаем из файлов напрямую
    files_to_load = [
        ('BaseUzb.json', 'json', '6445147'),  # Конституция
        ('2.json', 'json', None),  # Гражданский кодекс
        ('sss.txt', 'txt', None),
        ('zakon.txt', 'txt', None),
    ]
    
    total_loaded = 0
    
    for filename, file_type, law_id in files_to_load:
        file_path = os.path.join(project_root, filename)
        
        if not os.path.exists(file_path):
            logger.warning(f"✗ Файл не найден: {filename}")
            continue
        
        try:
            if file_type == 'json':
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read().strip()
                    if not content:
                        logger.warning(f"✗ Файл пустой: {filename}")
                        continue
                    data = json.loads(content)
                    if load_from_json_data(data, law_id):
                        total_loaded += 1
            elif file_type == 'txt':
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read().strip()
                    if not content:
                        logger.warning(f"✗ Файл пустой: {filename}")
                        continue
                    if load_from_txt_content(content, law_id):
                        total_loaded += 1
        except Exception as e:
            logger.error(f"✗ Ошибка при загрузке {filename}: {e}")
    
    logger.info("\n" + "=" * 60)
    logger.info(f"ИТОГИ: Загружено {total_loaded} файлов")
    logger.info("=" * 60)
    
    # Показываем что в базе
    db = SessionLocal()
    laws = db.query(Law).all()
    logger.info(f"\n📊 Всего законов в базе: {len(laws)}")
    for i, law in enumerate(laws, 1):
        logger.info(f"   {i}. {law.document_type}: {law.title[:60]}...")
    db.close()

