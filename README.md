# TechStore Manager

Вебзастосунок для роботи з базою даних **MS SQL Server (`TechStoreDB`)** — Лабораторна робота №3 (СРБД).

## Стек технологій

- **БД:** MS SQL Server (T-SQL: таблиці, збережені процедури, скалярні та таблична функції, тригери, користувацькі виключення `THROW 50001..50009`)
- **Backend:** ASP.NET Core 10 Web API (C#, ADO.NET / `Microsoft.Data.SqlClient`)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS

## Що потрібно для запуску

- MS SQL Server (локальний інстанс `.` із Windows Authentication)
- .NET 10 SDK
- Node.js 20+

## Як запустити

### 1. Розгорнути базу даних

Виконайте SQL-скрипт (створює БД `TechStoreDB` із таблицями, тестовими даними, функціями, тригерами та процедурами):

```powershell
sqlcmd -S "." -E -I -f 65001 -i sql/01_Init_TechStoreDB.sql
```

*(Якщо `TechStoreDB` уже існує з ЛР №1–2 і потрібно лише оновити процедури без втрати даних — запустіть `sqlcmd -S "." -d "TechStoreDB" -E -I -f 65001 -i sql/02_Lab3_Upgrade_TechStoreDB.sql`.)*

### 2. Запустити Backend

```powershell
cd backend/TechStore.Api
dotnet run --urls http://localhost:5050
```

### 3. Запустити Frontend

У другому терміналі:

```powershell
cd frontend
npm install
npm run dev
```

Відкрийте у браузері: **http://localhost:5173**
