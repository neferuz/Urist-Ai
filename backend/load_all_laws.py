#!/usr/bin/env python3
"""
Скрипт для загрузки всех законов из разных файлов в базу данных
"""
import os
import sys
import json
from pathlib import Path

# Добавляем путь к модулям
sys.path.insert(0, os.path.dirname(__file__))

from load_from_json import load_laws_from_json
from load_from_txt import load_law_from_txt
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def load_all_laws():
    """Загружает все законы из всех файлов"""
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    
    files_to_load = [
        {
            'path': os.path.join(project_root, 'BaseUzb.json'),
            'type': 'json',
            'name': 'Конституция (BaseUzb.json)'
        },
        {
            'path': os.path.join(project_root, '2.json'),
            'type': 'json',
            'name': 'Гражданский кодекс (2.json)'
        },
        {
            'path': os.path.join(project_root, 'sss.txt'),
            'type': 'txt',
            'name': 'Кодекс об административной ответственности (sss.txt)'
        },
        {
            'path': os.path.join(project_root, 'zakon.txt'),
            'type': 'txt',
            'name': 'Закон (zakon.txt)'
        }
    ]
    
    logger.info("=" * 60)
    logger.info("ЗАГРУЗКА ВСЕХ ЗАКОНОВ В БАЗУ ДАННЫХ")
    logger.info("=" * 60)
    
    loaded_count = 0
    failed_count = 0
    
    for file_info in files_to_load:
        file_path = file_info['path']
        file_type = file_info['type']
        file_name = file_info['name']
        
        if not os.path.exists(file_path):
            logger.warning(f"✗ Файл не найден: {file_name}")
            failed_count += 1
            continue
        
        file_size = os.path.getsize(file_path)
        if file_size == 0:
            logger.warning(f"✗ Файл пустой: {file_name}")
            failed_count += 1
            continue
        
        logger.info(f"\n📄 Загрузка: {file_name}")
        logger.info(f"   Размер: {file_size} bytes")
        
        try:
            if file_type == 'json':
                success = load_laws_from_json(file_path)
            elif file_type == 'txt':
                success = load_law_from_txt(file_path)
            else:
                logger.error(f"✗ Неизвестный тип файла: {file_type}")
                failed_count += 1
                continue
            
            if success:
                loaded_count += 1
                logger.info(f"✓ Успешно загружено: {file_name}")
            else:
                failed_count += 1
                logger.error(f"✗ Ошибка при загрузке: {file_name}")
        except Exception as e:
            failed_count += 1
            logger.error(f"✗ Ошибка при загрузке {file_name}: {e}", exc_info=True)
    
    logger.info("\n" + "=" * 60)
    logger.info("ИТОГИ ЗАГРУЗКИ:")
    logger.info("=" * 60)
    logger.info(f"✓ Успешно загружено: {loaded_count}")
    logger.info(f"✗ Ошибок: {failed_count}")
    logger.info("=" * 60)
    
    # Показываем что в базе
    from database import SessionLocal, Law
    db = SessionLocal()
    laws = db.query(Law).all()
    logger.info(f"\n📊 Всего законов в базе данных: {len(laws)}")
    for i, law in enumerate(laws, 1):
        logger.info(f"   {i}. {law.document_type}: {law.title[:60]}...")
    db.close()
    
    return loaded_count > 0

if __name__ == "__main__":
    success = load_all_laws()
    sys.exit(0 if success else 1)

