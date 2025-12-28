#!/usr/bin/env python3
"""
Проверяет файлы и загружает все законы в базу данных
"""
import os
import sys
import json
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from load_from_json import load_laws_from_json
from load_from_txt import load_law_from_txt
from database import SessionLocal, Law, init_db
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def check_file(file_path):
    """Проверяет, существует ли файл и не пустой ли он"""
    if not file_path.exists():
        return False, "Файл не найден"
    
    size = file_path.stat().st_size
    if size == 0:
        return False, "Файл пустой (0 байт) - нужно сохранить в редакторе!"
    
    return True, f"OK ({size} байт)"

def main():
    init_db()
    
    project_root = Path(__file__).resolve().parents[1]
    
    files_to_check = [
        ("BaseUzb.json", "json", "Конституция"),
        ("2.json", "json", "Гражданский кодекс"),
        ("sss.txt", "txt", "Кодекс об административной ответственности (краткая версия)"),
        ("zakon.txt", "txt", "Кодекс об административной ответственности (полная версия)"),
    ]
    
    logger.info("=" * 60)
    logger.info("ПРОВЕРКА ФАЙЛОВ")
    logger.info("=" * 60)
    
    all_ok = True
    for filename, file_type, description in files_to_check:
        file_path = project_root / filename
        ok, message = check_file(file_path)
        status = "✓" if ok else "✗"
        logger.info(f"{status} {description} ({filename}): {message}")
        if not ok:
            all_ok = False
    
    if not all_ok:
        logger.error("\n" + "=" * 60)
        logger.error("⚠️  НЕКОТОРЫЕ ФАЙЛЫ ПУСТЫЕ!")
        logger.error("=" * 60)
        logger.error("Пожалуйста, сохраните файлы BaseUzb.json и 2.json в редакторе")
        logger.error("(Ctrl+S / Cmd+S), затем запустите скрипт снова.")
        logger.error("=" * 60)
        return
    
    logger.info("\n" + "=" * 60)
    logger.info("ЗАГРУЗКА ВСЕХ ЗАКОНОВ")
    logger.info("=" * 60)
    
    # Очищаем базу
    db = SessionLocal()
    db.query(Law).delete()
    db.commit()
    db.close()
    logger.info("✓ База данных очищена")
    
    loaded_count = 0
    failed_count = 0
    
    for filename, file_type, description in files_to_check:
        file_path = project_root / filename
        
        logger.info(f"\n📄 Загрузка: {description} ({filename})")
        
        try:
            if file_type == "json":
                success = load_laws_from_json(str(file_path))
            elif file_type == "txt":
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

if __name__ == "__main__":
    main()

