#!/usr/bin/env python3
"""
Скрипт для загрузки законов с lex.uz в локальную базу данных
"""
import httpx
import asyncio
import re
from datetime import datetime
from sqlalchemy.orm import Session
from database import SessionLocal, Law, init_db
from bs4 import BeautifulSoup
import time
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Инициализация базы данных
init_db()

LEX_UZ_BASE_URL = "https://lex.uz"
LEX_UZ_SEARCH_URL = "https://lex.uz/uz/search"


async def fetch_document_list(page=1, limit=100):
    """Получает список документов с lex.uz"""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Попробуем получить список документов через поиск
            # Это упрощенная версия - в реальности нужно использовать API или парсить страницы
            response = await client.get(
                LEX_UZ_SEARCH_URL,
                params={
                    "page": page,
                    "limit": limit
                }
            )
            if response.status_code == 200:
                return response.text
            return None
    except Exception as e:
        logger.error(f"Error fetching document list: {e}")
        return None


async def fetch_document(url: str):
    """Получает конкретный документ с lex.uz"""
    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            response = await client.get(
                url,
                headers={
                    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'ru-RU,ru;q=0.9,uz;q=0.8',
                }
            )
            if response.status_code == 200:
                return response.text
            else:
                logger.warning(f"HTTP {response.status_code} for {url}")
                return None
    except Exception as e:
        logger.error(f"Error fetching document {url}: {e}")
        return None


def parse_document(html_content: str, url: str):
    """Парсит HTML документ и извлекает информацию"""
    try:
        soup = BeautifulSoup(html_content, 'html.parser')
        
        # Извлекаем основную информацию
        # Это упрощенный парсинг - нужно адаптировать под реальную структуру lex.uz
        title = soup.find('h1') or soup.find('title')
        title_text = title.get_text(strip=True) if title else "Без названия"
        
        # Ищем номер документа
        doc_number_match = re.search(r'№?\s*([A-ZА-ЯЁ\-\d]+)', title_text)
        doc_number = doc_number_match.group(1) if doc_number_match else None
        
        # Ищем дату
        date_match = re.search(r'(\d{1,2})\.(\d{1,2})\.(\d{4})', title_text)
        adoption_date = None
        if date_match:
            try:
                day, month, year = date_match.groups()
                adoption_date = datetime(int(year), int(month), int(day))
            except:
                pass
        
        # Извлекаем текст документа (пробуем разные селекторы)
        content = ""
        content_selectors = [
            ('div', {'class': 'document-content'}),
            ('div', {'id': 'content'}),
            ('div', {'class': 'content'}),
            ('article', {}),
            ('main', {}),
        ]
        
        for tag, attrs in content_selectors:
            content_div = soup.find(tag, attrs) if attrs else soup.find(tag)
            if content_div:
                content = content_div.get_text(separator='\n', strip=True)
                if len(content) > 100:  # Если нашли достаточно контента
                    break
        
        # Если не нашли, берем весь body
        if not content or len(content) < 100:
            body = soup.find('body')
            if body:
                # Убираем скрипты и стили
                for script in body(["script", "style", "nav", "header", "footer"]):
                    script.decompose()
                content = body.get_text(separator='\n', strip=True)
        
        # Извлекаем ID из URL (поддерживаем оба формата: /docs/ID и /uz/docs/-ID)
        lex_uz_id_match = re.search(r'/docs/([^/]+)', url)
        lex_uz_id = lex_uz_id_match.group(1) if lex_uz_id_match else None
        if lex_uz_id:
            # Убираем минус если есть
            lex_uz_id = lex_uz_id.lstrip('-')
        
        return {
            'title': title_text,
            'document_number': doc_number,
            'content': content,
            'adoption_date': adoption_date,
            'url': url,
            'lex_uz_id': lex_uz_id,
            'document_type': 'Закон',  # По умолчанию, можно улучшить парсинг
            'status': 'Amaldagi'  # По умолчанию
        }
    except Exception as e:
        logger.error(f"Error parsing document: {e}")
        return None


async def save_document_to_db(db: Session, doc_data: dict):
    """Сохраняет документ в базу данных"""
    try:
        if not doc_data or not doc_data.get('lex_uz_id'):
            return False
        
        # Проверяем, существует ли уже документ
        existing = db.query(Law).filter(Law.lex_uz_id == doc_data['lex_uz_id']).first()
        if existing:
            logger.info(f"Document {doc_data['lex_uz_id']} already exists, skipping")
            return False
        
        # Ограничиваем размер content (PostgreSQL имеет ограничения на размер индексов)
        content = doc_data.get('content', '')
        if content:
            # Ограничиваем до 100,000 символов для больших документов
            if len(content) > 100000:
                content = content[:100000] + "... [текст обрезан]"
        
        # Ограничиваем размер title (для индекса в PostgreSQL)
        title = doc_data.get('title', '')
        if title and len(title) > 500:
            title = title[:500] + "..."
        
        # Создаем новый документ
        law = Law(
            id=doc_data['lex_uz_id'],
            document_number=doc_data.get('document_number'),
            document_type=doc_data.get('document_type', 'Закон'),
            title=title,
            content=content,
            status=doc_data.get('status', 'Amaldagi'),
            adoption_date=doc_data.get('adoption_date'),
            url=doc_data.get('url'),
            lex_uz_id=doc_data['lex_uz_id']
        )
        
        db.add(law)
        db.commit()
        logger.info(f"Saved document: {doc_data.get('title', 'Unknown')[:50]}")
        return True
    except Exception as e:
        logger.error(f"Error saving document to DB: {e}")
        db.rollback()
        return False


async def load_documents_from_lex_uz(max_documents=1000, delay=1):
    """
    Загружает документы с lex.uz
    
    Args:
        max_documents: Максимальное количество документов для загрузки
        delay: Задержка между запросами (секунды)
    """
    db = SessionLocal()
    loaded_count = 0
    try:
        logger.info(f"Starting to load up to {max_documents} LAWS from lex.uz")
        logger.info("Loading only: Конституция, Кодексы, Законы (Qonunlar)")
        
        # Важные документы для загрузки (только законы, кодексы, конституция)
        important_docs = [
            "/docs/6445147",  # Конституция Республики Узбекистан
            # Добавим другие важные законы и кодексы по мере необходимости
        ]
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Загружаем важные документы (Конституция, кодексы, законы)
            for doc_path in important_docs:
                if loaded_count >= max_documents:
                    break
                
                url = f"{LEX_UZ_BASE_URL}{doc_path}"
                logger.info(f"Loading document: {url}")
                
                html_content = await fetch_document(url)
                if html_content:
                    doc_data = parse_document(html_content, url)
                    if doc_data:
                        # Проверяем тип документа - только законы, кодексы, конституция
                        doc_type = doc_data.get('document_type', '')
                        title_lower = doc_data.get('title', '').lower()
                        
                        is_valid = (
                            doc_type in ['Закон', 'Кодекс', 'Конституция'] or
                            'конституция' in title_lower or
                            'qonun' in title_lower or
                            'закон' in title_lower or
                            'кодекс' in title_lower or
                            'kodeks' in title_lower
                        )
                        
                        if is_valid:
                            saved = await save_document_to_db(db, doc_data)
                            if saved:
                                loaded_count += 1
                                logger.info(f"✓ Loaded {loaded_count}/{max_documents}: {doc_data.get('title', 'Unknown')[:60]}")
                        else:
                            logger.info(f"✗ Skipped (not a law): {doc_data.get('title', 'Unknown')[:50]}")
                
                await asyncio.sleep(delay)
            
            # Теперь ищем законы через поиск на сайте
            logger.info("Searching for laws on lex.uz...")
            try:
                # Пробуем найти законы через раздел "Qonunlar" (Законы)
                search_url = f"{LEX_UZ_BASE_URL}/uz"
                html_content = await fetch_document(search_url)
                
                if html_content:
                    soup = BeautifulSoup(html_content, 'html.parser')
                    # Ищем ссылки на документы
                    all_links = soup.find_all('a', href=re.compile(r'/docs/\d+|/uz/docs/-\d+'))
                    
                    logger.info(f"Found {len(all_links)} document links, filtering for laws...")
                    
                    for link in all_links:
                        if loaded_count >= max_documents:
                            break
                        
                        doc_path = link.get('href')
                        if doc_path and ('/docs/' in doc_path):
                            # Нормализуем путь
                            if doc_path.startswith('/uz/docs/'):
                                url = f"{LEX_UZ_BASE_URL}{doc_path}"
                            elif doc_path.startswith('/docs/'):
                                url = f"{LEX_UZ_BASE_URL}{doc_path}"
                            else:
                                continue
                            
                            html_content = await fetch_document(url)
                            if html_content:
                                doc_data = parse_document(html_content, url)
                                if doc_data:
                                    # Строгая фильтрация - только законы, кодексы, конституция
                                    doc_type = doc_data.get('document_type', '')
                                    title_lower = doc_data.get('title', '').lower()
                                    
                                    is_law = (
                                        doc_type in ['Закон', 'Кодекс', 'Конституция'] or
                                        ('конституция' in title_lower and 'республики узбекистан' in title_lower) or
                                        ('qonun' in title_lower and 'o\'zbekiston' in title_lower) or
                                        ('закон' in title_lower and 'республики узбекистан' in title_lower) or
                                        ('кодекс' in title_lower and 'республики узбекистан' in title_lower) or
                                        ('kodeks' in title_lower and 'o\'zbekiston' in title_lower)
                                    )
                                    
                                    # Исключаем указы, постановления и т.д.
                                    is_not_law = (
                                        'pq-' in title_lower or 'pf-' in title_lower or
                                        'указ' in title_lower or 'постановление' in title_lower or
                                        'qaror' in title_lower or 'farmon' in title_lower
                                    )
                                    
                                    if is_law and not is_not_law:
                                        # Дополнительная проверка - должен быть номер закона O'RQ- или "Закон Республики"
                                        title = doc_data.get('title', '')
                                        doc_num = doc_data.get('document_number', '')
                                        
                                        # Проверяем на настоящие законы
                                        title_lower_check = title.lower()
                                        is_real_law = (
                                            'o\'qr-' in title_lower_check or 
                                            'o‘qr-' in title_lower_check or
                                            'закон республики узбекистан' in title_lower_check or
                                            ('qonun' in title_lower_check and 'o\'zbekiston' in title_lower_check) or
                                            'конституция' in title_lower_check or
                                            'кодекс' in title_lower_check or
                                            'kodeks' in title_lower_check or
                                            doc_type == 'Конституция' or
                                            doc_type == 'Кодекс' or
                                            doc_type == 'Закон'
                                        )
                                        
                                        if is_real_law:
                                            saved = await save_document_to_db(db, doc_data)
                                            if saved:
                                                loaded_count += 1
                                                logger.info(f"✓ Loaded {loaded_count}/{max_documents}: {doc_data.get('title', 'Unknown')[:60]}")
                                        else:
                                            logger.info(f"✗ Skipped (not a real law): {title[:50]}")
                            
                            await asyncio.sleep(delay)
            except Exception as e:
                logger.error(f"Error searching for laws: {e}")
                import traceback
                logger.error(traceback.format_exc())
        
        # Не загружаем с главной страницы - там смешанные документы
        # Только законы через поиск и фильтрацию
        
        logger.info(f"Finished loading. Total documents loaded: {loaded_count}")
        
    except Exception as e:
        logger.error(f"Error in load_documents_from_lex_uz: {e}")
        import traceback
        logger.error(traceback.format_exc())
    finally:
        db.close()


def search_laws_in_db(db: Session, query: str, limit=10):
    """Ищет законы в локальной базе данных"""
    try:
        # Простой поиск по названию и содержанию
        results = db.query(Law).filter(
            (Law.title.ilike(f"%{query}%")) |
            (Law.content.ilike(f"%{query}%")) |
            (Law.document_number.ilike(f"%{query}%"))
        ).limit(limit).all()
        
        return results
    except Exception as e:
        logger.error(f"Error searching laws: {e}")
        return []


if __name__ == "__main__":
    print("Загрузчик законов с lex.uz")
    print("=" * 50)
    print("ВНИМАНИЕ: Это базовая версия.")
    print("Для полной загрузки нужен доступ к API lex.uz или детальный парсинг.")
    print("=" * 50)
    
    # Запускаем загрузку
    asyncio.run(load_documents_from_lex_uz(max_documents=100))

