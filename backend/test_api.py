#!/usr/bin/env python3
"""
Тестовый скрипт для проверки Timeweb Cloud AI API
"""
import httpx
import asyncio
import json
import os
from dotenv import load_dotenv

load_dotenv()

OPENAI_API_URL = os.getenv("OPENAI_API_URL", "https://agent.timeweb.cloud/api/v1/cloud-ai/agents/bbd689cc-3715-4771-9843-2cca24481ad8/v1")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

async def test_api():
    """Тестирует различные форматы запросов к API"""
    
    test_message = "Привет"
    
    formats = [
        {
            "name": "Format 1: Direct message",
            "url": OPENAI_API_URL,
            "json": {"message": test_message}
        },
        {
            "name": "Format 2: Messages array",
            "url": OPENAI_API_URL,
            "json": {"messages": [{"role": "user", "content": test_message}]}
        },
        {
            "name": "Format 3: OpenAI format",
            "url": f"{OPENAI_API_URL}/chat/completions",
            "json": {
                "model": "gpt-4",
                "messages": [{"role": "user", "content": test_message}],
                "temperature": 0.7
            }
        },
        {
            "name": "Format 4: Simple POST",
            "url": OPENAI_API_URL,
            "json": {"text": test_message}
        }
    ]
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        for fmt in formats:
            print(f"\n{'='*60}")
            print(f"Testing: {fmt['name']}")
            print(f"URL: {fmt['url']}")
            print(f"Payload: {json.dumps(fmt['json'], indent=2, ensure_ascii=False)}")
            print(f"{'='*60}")
            
            try:
                response = await client.post(
                    fmt['url'],
                    headers={
                        "Authorization": f"Bearer {OPENAI_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json=fmt['json']
                )
                
                print(f"Status Code: {response.status_code}")
                print(f"Response Headers: {dict(response.headers)}")
                print(f"Response Text (first 500 chars): {response.text[:500]}")
                
                if response.status_code == 200:
                    try:
                        data = response.json()
                        print(f"Response JSON: {json.dumps(data, indent=2, ensure_ascii=False)[:1000]}")
                    except:
                        print("Response is not JSON")
                
            except Exception as e:
                print(f"Error: {type(e).__name__}: {str(e)}")

if __name__ == "__main__":
    print(f"API URL: {OPENAI_API_URL}")
    print(f"API Key present: {bool(OPENAI_API_KEY)}")
    print(f"API Key (first 20 chars): {OPENAI_API_KEY[:20] if OPENAI_API_KEY else 'None'}...")
    asyncio.run(test_api())

