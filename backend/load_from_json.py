#!/usr/bin/env python3
"""
Скрипт для загрузки законов из JSON файла в базу данных
Поддерживает как один закон, так и массив законов
"""
import json
import os
import sys
from datetime import datetime
from pathlib import Path
from sqlalchemy.orm import Session
from database import SessionLocal, Law, init_db
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Инициализация базы данных
init_db()

def parse_date(date_str: str) -> datetime | None:
    """Парсит дату из формата DD.MM.YYYY"""
    if not date_str:
        return None
    try:
        return datetime.strptime(date_str, "%d.%m.%Y")
    except:
        try:
            # Пробуем другой формат
            return datetime.strptime(date_str, "%Y-%m-%d")
        except:
            return None

def build_content_from_json(data: dict) -> str:
    """Строит полный текст документа из JSON структуры"""
    content_parts = []
    
    # Добавляем преамбулу, если есть
    if 'preamble' in data and data['preamble']:
        content_parts.append("ПРЕАМБУЛА")
        content_parts.append(data['preamble'])
        content_parts.append("")
    
    # Добавляем часть, если есть
    if 'part' in data and data['part']:
        content_parts.append(data['part'].upper())
        content_parts.append("")
    
    # Добавляем разделы
    if 'sections' in data:
        for section in data['sections']:
            section_num = section.get('section_number', '')
            section_title = section.get('section_title', '')
            content_parts.append(f"РАЗДЕЛ {section_num}. {section_title}")
            content_parts.append("")
            
            # Обрабатываем подразделы (если есть)
            if 'subsections' in section:
                for subsection in section['subsections']:
                    subsection_num = subsection.get('subsection_number', '')
                    subsection_title = subsection.get('subsection_title', '')
                    content_parts.append(f"Подраздел {subsection_num}. {subsection_title}")
                    content_parts.append("")
                    
                    # Добавляем главы из подраздела
                    if 'chapters' in subsection:
                        for chapter in subsection['chapters']:
                            chapter_num = chapter.get('chapter_number', '')
                            chapter_title = chapter.get('chapter_title', '')
                            content_parts.append(f"Глава {chapter_num}. {chapter_title}")
                            content_parts.append("")
                            
                            # Обрабатываем параграфы (если есть)
                            if 'paragraphs' in chapter:
                                for paragraph in chapter['paragraphs']:
                                    paragraph_num = paragraph.get('paragraph_number', '')
                                    paragraph_title = paragraph.get('paragraph_title', '')
                                    content_parts.append(f"Параграф {paragraph_num}. {paragraph_title}")
                                    content_parts.append("")
                                    
                                    # Добавляем статьи из параграфа
                                    if 'articles' in paragraph:
                                        for article in paragraph['articles']:
                                            article_num = article.get('article', '')
                                            article_title = article.get('title', '')
                                            article_text = article.get('text', '')
                                            if article_title:
                                                content_parts.append(f"Статья {article_num}. {article_title}")
                                            else:
                                                content_parts.append(f"Статья {article_num}.")
                                            content_parts.append(article_text)
                                            content_parts.append("")
                            # Если нет параграфов, добавляем статьи напрямую из главы
                            elif 'articles' in chapter:
                                for article in chapter['articles']:
                                    article_num = article.get('article', '')
                                    article_title = article.get('title', '')
                                    article_text = article.get('text', '')
                                    if article_title:
                                        content_parts.append(f"Статья {article_num}. {article_title}")
                                    else:
                                        content_parts.append(f"Статья {article_num}.")
                                    content_parts.append(article_text)
                                    content_parts.append("")
                    
                    content_parts.append("")
            
            # Если нет подразделов, обрабатываем главы напрямую
            elif 'chapters' in section:
                for chapter in section['chapters']:
                    chapter_num = chapter.get('chapter_number', '')
                    chapter_title = chapter.get('chapter_title', '')
                    content_parts.append(f"Глава {chapter_num}. {chapter_title}")
                    content_parts.append("")
                    
                    # Обрабатываем параграфы (если есть)
                    if 'paragraphs' in chapter:
                        for paragraph in chapter['paragraphs']:
                            paragraph_num = paragraph.get('paragraph_number', '')
                            paragraph_title = paragraph.get('paragraph_title', '')
                            content_parts.append(f"Параграф {paragraph_num}. {paragraph_title}")
                            content_parts.append("")
                            
                            # Добавляем статьи из параграфа
                            if 'articles' in paragraph:
                                for article in paragraph['articles']:
                                    article_num = article.get('article', '')
                                    article_title = article.get('title', '')
                                    article_text = article.get('text', '')
                                    if article_title:
                                        content_parts.append(f"Статья {article_num}. {article_title}")
                                    else:
                                        content_parts.append(f"Статья {article_num}.")
                                    content_parts.append(article_text)
                                    content_parts.append("")
                    # Если нет параграфов, добавляем статьи напрямую из главы
                    elif 'articles' in chapter:
                        for article in chapter['articles']:
                            article_num = article.get('article', '')
                            article_title = article.get('title', '')
                            article_text = article.get('text', '')
                            if article_title:
                                content_parts.append(f"Статья {article_num}. {article_title}")
                            else:
                                content_parts.append(f"Статья {article_num}.")
                            content_parts.append(article_text)
                            content_parts.append("")
            
            content_parts.append("")
    
    # Если нет sections, но есть content напрямую
    if not content_parts and 'content' in data:
        return data['content']
    
    return "\n".join(content_parts)

def load_laws_from_json(json_path: str):
    """Загружает законы из JSON файла в базу данных"""
    db = SessionLocal()
    loaded_count = 0
    try:
        # Читаем JSON файл
        with open(json_path, 'r', encoding='utf-8') as f:
            content = f.read().strip()
            if not content:
                logger.error("JSON file is empty")
                return False
            
            # Пробуем загрузить как объект или массив
            try:
                data = json.loads(content)
            except json.JSONDecodeError as e:
                logger.error(f"Invalid JSON: {e}")
                return False
        
        # Если это массив законов
        if isinstance(data, list):
            laws_data = data
        # Если это один закон
        elif isinstance(data, dict):
            laws_data = [data]
        else:
            logger.error("Invalid JSON structure")
            return False
        
        logger.info(f"Found {len(laws_data)} law(s) in JSON file")
        
        for law_data in laws_data:
            if not law_data or not isinstance(law_data, dict):
                continue
            
            logger.info(f"Loading document: {law_data.get('title', 'Unknown')}")
            
            # Генерируем ID из title или используем существующий
            law_id = law_data.get('id') or law_data.get('lex_uz_id') or str(abs(hash(law_data.get('title', ''))))
            
            # Проверяем, существует ли уже документ
            existing = db.query(Law).filter(Law.id == law_id).first()
            if existing:
                logger.info(f"Document {law_id} already exists, updating...")
                db.delete(existing)
                db.commit()
            
            # Строим полный текст
            full_content = build_content_from_json(law_data)
            
            # Ограничиваем размер content (PostgreSQL имеет ограничения)
            if len(full_content) > 100000:
                full_content = full_content[:100000] + "... [текст обрезан]"
            
            # Ограничиваем размер title
            title = law_data.get('title', 'Документ')
            if len(title) > 500:
                title = title[:500]
            
            # Определяем тип документа
            doc_type = law_data.get('document_type')
            if not doc_type:
                # Автоматически определяем тип по названию
                title_lower = title.lower()
                if 'конституция' in title_lower:
                    doc_type = 'Конституция'
                elif 'кодекс' in title_lower or 'kodeks' in title_lower:
                    doc_type = 'Кодекс'
                elif 'закон' in title_lower or 'qonun' in title_lower:
                    doc_type = 'Закон'
                else:
                    doc_type = 'Закон'  # По умолчанию
            
            # Парсим даты (поддерживаем разные форматы полей)
            adoption_date = parse_date(law_data.get('date', '') or law_data.get('adoption_date', ''))
            effective_date = parse_date(law_data.get('entry_into_force', ''))
            
            # Получаем номер документа если есть
            doc_number = law_data.get('document_number') or law_data.get('number')
            
            # URL
            url = law_data.get('url') or f"https://lex.uz/docs/{law_id}"
            
            # Создаем документ
            law = Law(
                id=law_id,
                document_number=doc_number,
                document_type=doc_type,
                title=title,
                content=full_content,
                status=law_data.get('status', 'Amaldagi'),
                adoption_date=adoption_date,
                effective_date=effective_date,
                url=url,
                lex_uz_id=law_data.get('lex_uz_id') or law_id
            )
            
            db.add(law)
            db.commit()
            loaded_count += 1
            logger.info(f"✓ Successfully loaded: {title}")
            logger.info(f"  Type: {doc_type}, Content length: {len(full_content)} characters")
            if 'sections' in law_data:
                logger.info(f"  Sections: {len(law_data.get('sections', []))}")
        
        logger.info(f"✓ Total loaded: {loaded_count} law(s)")
        return True
        
    except Exception as e:
        logger.error(f"Error loading from JSON: {e}", exc_info=True)
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    # Путь к JSON файлу (относительно корня проекта)
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    json_path = os.path.join(project_root, "BaseUzb.json")
    
    logger.info(f"Looking for JSON file at: {json_path}")
    
    if not os.path.exists(json_path):
        logger.error(f"JSON file not found: {json_path}")
        sys.exit(1)
    
    logger.info("=" * 60)
    logger.info("Загрузка законов из JSON файла")
    logger.info("=" * 60)
    
    success = load_laws_from_json(json_path)
    
    if success:
        logger.info("=" * 60)
        logger.info("✓ Загрузка завершена успешно!")
        logger.info("=" * 60)
    else:
        logger.error("=" * 60)
        logger.error("✗ Ошибка при загрузке!")
        logger.error("=" * 60)
        sys.exit(1)
