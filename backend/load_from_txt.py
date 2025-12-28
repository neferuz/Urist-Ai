#!/usr/bin/env python3
"""
Скрипт для загрузки законов из текстового файла в базу данных
Парсит структурированный текст с разделами, главами и статьями
"""
import os
import sys
import re
from datetime import datetime
from sqlalchemy.orm import Session
from database import SessionLocal, Law, init_db
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Инициализация базы данных
init_db()

def parse_date(date_str: str) -> datetime | None:
    """Парсит дату из различных форматов"""
    if not date_str:
        return None
    try:
        return datetime.strptime(date_str, "%d.%m.%Y")
    except:
        try:
            return datetime.strptime(date_str, "%Y-%m-%d")
        except:
            return None

def parse_text_law(text_content: str) -> dict:
    """Парсит текст закона и извлекает структуру"""
    lines = text_content.split('\n')
    
    # Извлекаем название (первая строка)
    title = lines[0].strip() if lines else "Документ"
    
    # Определяем тип документа
    doc_type = 'Закон'
    title_lower = title.lower()
    if 'кодекс' in title_lower:
        doc_type = 'Кодекс'
    elif 'конституция' in title_lower:
        doc_type = 'Конституция'
    
    # Строим полный текст с сохранением структуры
    content_parts = [title, ""]
    
    current_section = None
    current_chapter = None
    current_article = None
    
    i = 1
    while i < len(lines):
        line = lines[i].strip()
        
        if not line:
            i += 1
            continue
        
        # Раздел
        section_match = re.match(r'РАЗДЕЛ\s+(ПЕРВЫЙ|ВТОРОЙ|ТРЕТИЙ|ЧЕТВЕРТЫЙ|ПЯТЫЙ|ШЕСТОЙ|СЕДЬМОЙ|ВОСЬМОЙ|ДЕВЯТЫЙ|ДЕСЯТЫЙ|I+|II+|III+|IV+|V+|VI+|VII+|VIII+|IX+|X+|\d+)', line, re.IGNORECASE)
        if section_match:
            if current_article:
                content_parts.append("")
            if current_chapter:
                content_parts.append("")
            if current_section:
                content_parts.append("")
            
            section_text = line
            # Следующая строка может быть названием раздела
            if i + 1 < len(lines) and lines[i + 1].strip() and not re.match(r'РАЗДЕЛ|ГЛАВА|СТАТЬЯ', lines[i + 1].strip(), re.IGNORECASE):
                section_text += "\n" + lines[i + 1].strip()
                i += 1
            
            content_parts.append(section_text)
            content_parts.append("")
            current_section = section_text
            current_chapter = None
            current_article = None
            i += 1
            continue
        
        # Глава
        chapter_match = re.match(r'ГЛАВА\s+(I+|II+|III+|IV+|V+|VI+|VII+|VIII+|IX+|X+|\d+)\.?\s*(.+)', line, re.IGNORECASE)
        if chapter_match:
            if current_article:
                content_parts.append("")
            if current_chapter:
                content_parts.append("")
            
            chapter_num = chapter_match.group(1)
            chapter_title = chapter_match.group(2).strip() if chapter_match.group(2) else ""
            chapter_text = f"Глава {chapter_num}. {chapter_title}".strip()
            content_parts.append(chapter_text)
            content_parts.append("")
            current_chapter = chapter_text
            current_article = None
            i += 1
            continue
        
        # Статья
        article_match = re.match(r'СТАТЬЯ\s+(\d+[а-я]?)\s*\.?\s*(.+)', line, re.IGNORECASE)
        if article_match:
            if current_article:
                content_parts.append("")
            
            article_num = article_match.group(1)
            article_title = article_match.group(2).strip() if article_match.group(2) else ""
            
            if article_title:
                content_parts.append(f"Статья {article_num}. {article_title}")
            else:
                content_parts.append(f"Статья {article_num}.")
            
            current_article = article_num
            i += 1
            continue
        
        # Обычный текст (часть статьи или другой контент)
        if current_article or not re.match(r'РАЗДЕЛ|ГЛАВА|СТАТЬЯ', line, re.IGNORECASE):
            # Пропускаем служебные строки
            if not re.match(r'См\.\s+предыдущую\s+редакцию|Ознакомьтесь|\(.*редакции.*\)', line, re.IGNORECASE):
                content_parts.append(line)
        
        i += 1
    
    full_content = "\n".join(content_parts)
    
    return {
        'title': title,
        'document_type': doc_type,
        'content': full_content
    }

def load_law_from_txt(txt_path: str):
    """Загружает закон из текстового файла в базу данных"""
    db = SessionLocal()
    try:
        # Читаем текстовый файл
        with open(txt_path, 'r', encoding='utf-8') as f:
            text_content = f.read().strip()
        
        if not text_content:
            logger.error("Text file is empty")
            return False
        
        logger.info("Parsing text file...")
        law_data = parse_text_law(text_content)
        
        logger.info(f"Loading document: {law_data['title']}")
        
        # Генерируем ID из названия
        law_id = str(abs(hash(law_data['title'])))
        
        # Проверяем, существует ли уже документ
        existing = db.query(Law).filter(Law.id == law_id).first()
        if existing:
            logger.info(f"Document {law_id} already exists, updating...")
            db.delete(existing)
            db.commit()
        
        # Ограничиваем размер content (PostgreSQL имеет ограничения на индексы)
        content = law_data['content']
        # Ограничиваем до 20,000 символов для очень больших документов
        # Это достаточно для поиска и контекста, но не перегружает базу
        if len(content) > 20000:
            # Берем начало документа (первые 15000 символов) и конец (последние 5000)
            first_part = content[:15000]
            last_part = content[-5000:] if len(content) > 20000 else ""
            skipped = len(content) - 20000
            content = first_part + "\n\n... [пропущено " + str(skipped) + " символов] ...\n\n" + last_part
        
        # Ограничиваем размер title
        title = law_data['title']
        if len(title) > 500:
            title = title[:500]
        
        # Создаем документ
        law = Law(
            id=law_id,
            document_number=None,
            document_type=law_data['document_type'],
            title=title,
            content=content,
            status='Amaldagi',
            adoption_date=None,
            effective_date=None,
            url=f"https://lex.uz/docs/{law_id}",
            lex_uz_id=law_id
        )
        
        db.add(law)
        db.commit()
        logger.info(f"✓ Successfully loaded: {title}")
        logger.info(f"  Type: {law_data['document_type']}, Content length: {len(content)} characters")
        
        return True
        
    except Exception as e:
        logger.error(f"Error loading from TXT: {e}", exc_info=True)
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    # Путь к текстовому файлу
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    txt_path = os.path.join(project_root, "sss.txt")
    
    logger.info(f"Looking for text file at: {txt_path}")
    
    if not os.path.exists(txt_path):
        logger.error(f"Text file not found: {txt_path}")
        sys.exit(1)
    
    logger.info("=" * 60)
    logger.info("Загрузка закона из текстового файла")
    logger.info("=" * 60)
    
    success = load_law_from_txt(txt_path)
    
    if success:
        logger.info("=" * 60)
        logger.info("✓ Загрузка завершена успешно!")
        logger.info("=" * 60)
    else:
        logger.error("=" * 60)
        logger.error("✗ Ошибка при загрузке!")
        logger.error("=" * 60)
        sys.exit(1)

