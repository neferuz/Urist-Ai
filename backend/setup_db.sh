#!/bin/bash

# Скрипт для создания базы данных PostgreSQL

echo "Создание базы данных urist..."

# Проверка наличия PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "PostgreSQL не установлен!"
    echo "Установите PostgreSQL:"
    echo "  macOS: brew install postgresql@14"
    echo "  Ubuntu: sudo apt-get install postgresql"
    exit 1
fi

# Создание базы данных
psql -U postgres << EOF
-- Создаем базу данных если её нет
SELECT 'CREATE DATABASE urist'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'urist')\gexec

-- Подключаемся к базе
\c urist

-- Таблицы будут созданы автоматически через SQLAlchemy
EOF

echo "База данных urist создана!"
echo "Таблицы будут созданы автоматически при первом запуске приложения."

