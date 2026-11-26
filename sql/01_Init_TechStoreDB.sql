USE master;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'TechStoreDB') IS NOT NULL
BEGIN
    ALTER DATABASE TechStoreDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE TechStoreDB;
END;
GO

CREATE DATABASE TechStoreDB;
GO

USE TechStoreDB;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
SET DATEFIRST 7;
GO

CREATE TABLE dbo.StoreSections (
    SectionID   INT IDENTITY(1,1) NOT NULL,
    SectionName NVARCHAR(50)      NOT NULL,
    FloorNumber TINYINT           NOT NULL
        CONSTRAINT DF_StoreSections_Floor DEFAULT (1),
    SectionInfo NVARCHAR(300)     NULL
        CONSTRAINT DF_StoreSections_Info DEFAULT (NULL),

    CONSTRAINT PK_StoreSections PRIMARY KEY CLUSTERED (SectionID ASC),
    CONSTRAINT UQ_StoreSections_Name UNIQUE (SectionName),
    CONSTRAINT CK_StoreSections_Floor CHECK (FloorNumber BETWEEN 1 AND 5)
);
GO

CREATE TABLE dbo.Brands (
    BrandID      INT IDENTITY(1,1) NOT NULL,
    BrandName    NVARCHAR(50)      NOT NULL,
    Country      NVARCHAR(50)      NOT NULL,
    SupportEmail VARCHAR(100)      NULL,

    CONSTRAINT PK_Brands PRIMARY KEY CLUSTERED (BrandID ASC),
    CONSTRAINT UQ_Brands_Name UNIQUE (BrandName)
);
GO

CREATE TABLE dbo.Staff (
    StaffID     INT IDENTITY(1,1) NOT NULL,
    FullName    NVARCHAR(80)      NOT NULL,
    Position    NVARCHAR(40)      NOT NULL
        CONSTRAINT DF_Staff_Position DEFAULT (N'Консультант'),
    HomeAddress NVARCHAR(100)     NOT NULL,
    Phone       VARCHAR(20)       NOT NULL,
    SectionID   INT               NOT NULL,

    CONSTRAINT PK_Staff PRIMARY KEY CLUSTERED (StaffID ASC),
    CONSTRAINT UQ_Staff_Phone UNIQUE (Phone),
    CONSTRAINT FK_Staff_StoreSections FOREIGN KEY (SectionID)
        REFERENCES dbo.StoreSections (SectionID)
        ON UPDATE CASCADE
        ON DELETE NO ACTION
);
GO

CREATE TABLE dbo.Products (
    ProductID   INT IDENTITY(1,1) NOT NULL,
    SKU         VARCHAR(20)       NOT NULL,
    ProductName NVARCHAR(100)     NOT NULL,
    Price       DECIMAL(10, 2)    NOT NULL,
    Quantity    INT               NOT NULL
        CONSTRAINT DF_Products_Quantity DEFAULT (0),
    BrandID     INT               NOT NULL,
    SectionID   INT               NOT NULL,
    Description NVARCHAR(250)     NULL
        CONSTRAINT DF_Products_Description DEFAULT (NULL),

    CONSTRAINT PK_Products PRIMARY KEY CLUSTERED (ProductID ASC),
    CONSTRAINT UQ_Products_SKU UNIQUE (SKU),
    CONSTRAINT CK_Products_Price CHECK (Price > 0),
    CONSTRAINT CK_Products_Quantity CHECK (Quantity >= 0),
    CONSTRAINT FK_Products_Brands FOREIGN KEY (BrandID)
        REFERENCES dbo.Brands (BrandID)
        ON UPDATE CASCADE
        ON DELETE NO ACTION,
    CONSTRAINT FK_Products_StoreSections FOREIGN KEY (SectionID)
        REFERENCES dbo.StoreSections (SectionID)
        ON UPDATE CASCADE
        ON DELETE NO ACTION
);
GO

CREATE TABLE dbo.SalesOrders (
    SaleID    INT IDENTITY(1,1) NOT NULL,
    ReceiptNo INT               NOT NULL,
    ProductID INT               NOT NULL,
    StaffID   INT               NULL,
    SaleDate  DATE              NOT NULL
        CONSTRAINT DF_SalesOrders_SaleDate DEFAULT (CAST(GETDATE() AS DATE)),
    Quantity  INT               NOT NULL,

    CONSTRAINT PK_SalesOrders PRIMARY KEY CLUSTERED (SaleID ASC),
    CONSTRAINT CK_SalesOrders_ReceiptNo CHECK (ReceiptNo > 0),
    CONSTRAINT CK_SalesOrders_Quantity CHECK (Quantity > 0),
    CONSTRAINT FK_SalesOrders_Products FOREIGN KEY (ProductID)
        REFERENCES dbo.Products (ProductID)
        ON UPDATE CASCADE
        ON DELETE NO ACTION,
    CONSTRAINT FK_SalesOrders_Staff FOREIGN KEY (StaffID)
        REFERENCES dbo.Staff (StaffID)
        ON UPDATE NO ACTION
        ON DELETE SET NULL
);
GO

CREATE TABLE dbo.SalesLogs
(
    Id         INT      NOT NULL IDENTITY(1,1),
    SaleID     INT      NOT NULL,
    ModifyDate DATETIME NOT NULL,
    CONSTRAINT PK_SALELOGS PRIMARY KEY (Id)
);
GO

CREATE TABLE dbo.ProductsOffHoursLog
(
    LogID       INT           NOT NULL IDENTITY(1,1),
    AttemptDate DATETIME      NOT NULL,
    DayName     NVARCHAR(30)  NOT NULL,
    UserName    NVARCHAR(128) NOT NULL,
    SKU         VARCHAR(20)   NOT NULL,
    ProductName NVARCHAR(100) NOT NULL,
    Reason      NVARCHAR(200) NOT NULL,
    CONSTRAINT PK_ProductsOffHoursLog PRIMARY KEY (LogID)
);
GO

CREATE NONCLUSTERED INDEX IX_Products_Section_Price
ON dbo.Products (SectionID ASC, Price ASC)
INCLUDE (BrandID, ProductName, Quantity);
GO

CREATE NONCLUSTERED INDEX IX_SalesOrders_Receipt_Product
ON dbo.SalesOrders (ReceiptNo ASC, ProductID ASC)
INCLUDE (Quantity, SaleDate);
GO

CREATE VIEW dbo.vw_ProductCatalog
AS
SELECT
    p.ProductID,
    p.SKU,
    p.ProductName,
    b.BrandName,
    b.Country AS BrandCountry,
    s.SectionName,
    p.Price,
    p.Quantity,
    CAST(p.Price * p.Quantity AS DECIMAL(12, 2)) AS TotalStockValue,
    p.Description
FROM dbo.Products AS p
INNER JOIN dbo.Brands AS b ON p.BrandID = b.BrandID
INNER JOIN dbo.StoreSections AS s ON p.SectionID = s.SectionID;
GO

CREATE VIEW dbo.vw_SalesReport
AS
SELECT
    so.SaleID,
    so.ReceiptNo,
    so.SaleDate,
    p.SKU,
    p.ProductName,
    b.BrandName,
    s.SectionName,
    st.FullName AS SellerName,
    so.Quantity AS SoldQty,
    p.Price AS UnitPrice,
    CAST(so.Quantity * p.Price AS DECIMAL(12, 2)) AS LineTotal
FROM dbo.SalesOrders AS so
INNER JOIN dbo.Products AS p ON so.ProductID = p.ProductID
INNER JOIN dbo.Brands AS b ON p.BrandID = b.BrandID
INNER JOIN dbo.StoreSections AS s ON p.SectionID = s.SectionID
LEFT JOIN dbo.Staff AS st ON so.StaffID = st.StaffID;
GO

CREATE SYNONYM dbo.syn_Catalog FOR dbo.vw_ProductCatalog;
CREATE SYNONYM dbo.syn_Orders  FOR dbo.SalesOrders;
GO

INSERT INTO dbo.StoreSections (SectionName, FloorNumber, SectionInfo) VALUES
(N'Процесори та плати',     1, N'Центральні процесори, материнські плати, кулери'),
(N'Відеокарти',             1, N'Дискретні графічні прискорювачі NVIDIA та AMD'),
(N'Накопичувачі даних',     1, N'Твердотільні накопичувачі SSD та жорсткі диски HDD'),
(N'Периферія та аксесуари', 2, N'Клавіатури, миші, гарнітури та килимки'),
(N'Мережеве обладнання',    2, N'Маршрутизатори, комутатори та Wi-Fi адаптери'),
(N'Ноутбуки та монітори',   2, N'Портативні ПК та ігрові дисплеї'),
(N'Системи охолодження та корпуси', 1, N'Повітряні кулери, СРО та корпуси ATX');
GO

INSERT INTO dbo.Brands (BrandName, Country, SupportEmail) VALUES
(N'ASUS',     N'Тайвань',         'support@asus.com'),
(N'MSI',      N'Тайвань',         'service@msi.com'),
(N'Gigabyte', N'Тайвань',         'tech@gigabyte.com'),
(N'Samsung',  N'Південна Корея',  'help@samsung.com'),
(N'Logitech', N'Швейцарія',       'care@logitech.com'),
(N'AMD',      N'США',             'support@amd.com'),
(N'Kingston', N'США',             'eu_support@kingston.com');
GO

INSERT INTO dbo.Staff (FullName, Position, HomeAddress, Phone, SectionID) VALUES
(N'Коваленко Олександр Ігорович', N'Manager',           N'м. Харків, пр. Науки, 14',         '+380501112233', 1),
(N'Мельник Ірина Сергіївна',      N'Старший продавець', N'м. Харків, вул. Сумська, 72',      '+380672223344', 2),
(N'Бондаренко Дмитро Олегович',   N'Консультант',       N'м. Полтава, вул. Соборності, 21',  '+380933334455', 2),
(N'Шевченко Марія Андріївна',     N'Консультант',       N'м. Харків, вул. Клочківська, 190', '+380664445566', 3),
(N'Ткаченко Артем Вікторович',    N'Консультант',       N'м. Київ, вул. Хрещатик, 10',       '+380975556677', 4),
(N'Кравченко Наталія Петрівна',   N'Manager',           N'м. Харків, пр. Героїв Харкова, 55','+380506667788', 5);
GO

INSERT INTO dbo.Products (SKU, ProductName, Price, Quantity, BrandID, SectionID, Description) VALUES
('CPU-AMD-7600',  N'Процесор AMD Ryzen 5 7600',             8200.00,  15, 6, 1, N'6 ядер, 12 потоків, Socket AM5'),
('CPU-AMD-7800X', N'Процесор AMD Ryzen 7 7800X3D',        17900.00,   7, 6, 1, N'Ігровий процесор з 3D V-Cache'),
('MB-ASUS-B650',  N'Материнська плата ASUS TUF B650-PLUS', 7600.00,  12, 1, 1, N'Підтримка DDR5 та PCIe 5.0'),
('GPU-ASUS-4060', N'Відеокарта ASUS Dual RTX 4060 8GB',   13500.00,   4, 1, 2, N'Ігрова відеокарта середнього класу'),
('GPU-MSI-4060T', N'Відеокарта MSI Ventus 2X RTX 4060 Ti',17800.00,   6, 2, 2, N'Охолодження Torx Fan 4.0'),
('GPU-ASUS-4070S',N'Відеокарта ASUS ROG Strix RTX 4070S', 29500.00,  18, 1, 2, N'Флагманська лінійка ROG'),
('GPU-GIG-7800XT',N'Відеокарта Gigabyte Gaming RX 7800XT',24200.00,  27, 3, 2, N'16 ГБ пам''яті GDDR6'),
('GPU-MSI-4070',  N'Відеокарта MSI Gaming X Slim RTX 4070',26900.00, 51, 2, 2, N'Тонкий трислотовий дизайн'),
('GPU-GIG-3050',  N'Відеокарта Gigabyte Windforce RTX 3050',8900.00, 54, 3, 2, N'Бюджетна модель без дод. живлення'),
('SSD-SAM-990P',  N'Накопичувач SSD Samsung 990 PRO 1TB',  4850.00,  25, 4, 3, N'NVMe M.2 PCIe 4.0 до 7450 МБ/с'),
('SSD-KNG-NV2',   N'Накопичувач SSD Kingston NV2 1TB',     2450.00,  40, 7, 3, N'Доступний M.2 накопичувач'),
('PER-LOG-GPRO',  N'Миша бездротова Logitech G Pro X',     5400.00,  19, 5, 4, N'Ультралегка кіберспортивна миша'),
('PER-ASUS-SCOPE',N'Клавіатура ASUS ROG Strix Scope II',   6100.00,  11, 1, 4, N'Механічні перемикачі NX Snow'),
('NET-ASUS-AX58', N'Маршрутизатор ASUS RT-AX58U Wi-Fi 6',  4200.00,  14, 1, 5, N'Дводіапазонний гігабітний роутер'),
('GPU-ASUS-4080S',N'Відеокарта ASUS TUF Gaming RTX 4080 Super', 44900.00, 8, 1, 2, N'16 ГБ GDDR6X, посилене охолодження'),
('GPU-MSI-4070TS',N'Відеокарта MSI Gaming X Trio RTX 4070 Ti S', 36500.00, 10, 2, 2, N'Система охолодження Tri Frozr 3'),
('GPU-GIG-7900XT',N'Відеокарта Gigabyte Radeon RX 7900 XT 20GB', 33800.00, 9, 3, 2, N'20 ГБ пам''яті GDDR6, Windforce'),
('GPU-GIG-4060E', N'Відеокарта Gigabyte Eagle OC RTX 4060 8GB', 13200.00, 15, 3, 2, N'Тривентиляторна версія із заводським розгоном');
GO

INSERT INTO dbo.SalesOrders (ReceiptNo, ProductID, StaffID, SaleDate, Quantity) VALUES
(1001,  1, 1, '2026-10-18', 2),
(1001,  3, 1, '2026-10-18', 2),
(1002,  4, 2, '2026-10-19', 1),
(1003, 10, 4, '2026-10-20', 3),
(1003, 12, 5, '2026-10-20', 1),
(1004,  6, 2, '2026-10-22', 1),
(1005, 11, 4, '2026-10-23', 4),
(1006, 14, 6, '2026-10-24', 2);
GO

CREATE FUNCTION dbo.fn_CountProductsBelowAvgPrice ()
RETURNS INT
AS
BEGIN
    DECLARE @RowCount INT;

    SELECT @RowCount = COUNT(*)
    FROM dbo.Products
    WHERE Price < (SELECT AVG(Price) FROM dbo.Products);

    RETURN ISNULL(@RowCount, 0);
END;
GO

CREATE FUNCTION dbo.fn_CountBrandsAbovePriceInSection
(
    @MinPrice    DECIMAL(10, 2),
    @SectionName NVARCHAR(50)
)
RETURNS NVARCHAR(50)
AS
BEGIN
    DECLARE @BrandsCount INT;

    SELECT @BrandsCount = COUNT(DISTINCT p.BrandID)
    FROM dbo.Products AS p
    INNER JOIN dbo.StoreSections AS s ON p.SectionID = s.SectionID
    WHERE p.Price > @MinPrice
      AND s.SectionName = @SectionName;

    IF ISNULL(@BrandsCount, 0) = 0
        RETURN N'Інформація відсутня';

    RETURN CAST(@BrandsCount AS NVARCHAR(50));
END;
GO

CREATE FUNCTION dbo.fn_CountProductsCheaperThan
(
    @MaxPrice DECIMAL(10, 2)
)
RETURNS INT
AS
BEGIN
    DECLARE @TempCount INT;

    SELECT @TempCount = COUNT(*)
    FROM dbo.Products
    WHERE Price < @MaxPrice;

    RETURN ISNULL(@TempCount, 0);
END;
GO

CREATE FUNCTION dbo.fn_GetProductsCheaperThan
(
    @MaxPrice DECIMAL(10, 2)
)
RETURNS TABLE
AS
RETURN
(
    SELECT
        p.ProductID,
        p.SKU,
        p.ProductName,
        b.BrandName,
        s.SectionName,
        p.Price,
        p.Quantity
    FROM dbo.Products AS p
    INNER JOIN dbo.Brands AS b ON p.BrandID = b.BrandID
    INNER JOIN dbo.StoreSections AS s ON p.SectionID = s.SectionID
    WHERE p.Price < @MaxPrice
);
GO

CREATE TRIGGER dbo.tr_SalesLogging
ON dbo.SalesOrders
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.SalesLogs (SaleID, ModifyDate)
    SELECT i.SaleID, GETDATE()
    FROM inserted AS i;
END;
GO

CREATE TRIGGER dbo.createOrdersTrigger
ON dbo.Products
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Now DATETIME = GETDATE();
    DECLARE @DayOfWeek INT = DATEPART(dw, @Now);
    DECLARE @Hour INT = DATEPART(HOUR, @Now);

    IF (@DayOfWeek IN (1, 7) OR @Hour < 9 OR @Hour >= 18)
    BEGIN
        INSERT INTO dbo.ProductsOffHoursLog (AttemptDate, DayName, UserName, SKU, ProductName, Reason)
        SELECT
            @Now,
            DATENAME(dw, @Now),
            SYSTEM_USER,
            i.SKU,
            i.ProductName,
            CASE
                WHEN @DayOfWeek IN (1, 7) THEN N'Спроба додавання товару у вихідний день'
                ELSE N'Спроба додавання товару у неробочі години (поза 09:00-18:00)'
            END
        FROM inserted AS i;

        RAISERROR (N'You cannot modify orders in non-working hours (Saturday, Sunday, or outside 09:00-18:00). Attempt logged.', 16, 1);
    END
    ELSE
    BEGIN
        INSERT INTO dbo.Products (SKU, ProductName, Price, Quantity, BrandID, SectionID, Description)
        SELECT SKU, ProductName, Price, Quantity, BrandID, SectionID, Description
        FROM inserted;
    END;
END;
GO

CREATE TRIGGER dbo.tr_UpdateSectionInfoOn10thProduct
ON dbo.SalesOrders
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH AffectedSections AS (
        SELECT DISTINCT p.SectionID
        FROM inserted AS i
        INNER JOIN dbo.Products AS p ON i.ProductID = p.ProductID
    ),
    QualifyingSections AS (
        SELECT
            p.SectionID,
            COUNT(DISTINCT so.ProductID) AS DistinctProductsSold,
            SUM(so.Quantity)             AS TotalUnitsSold
        FROM dbo.SalesOrders AS so
        INNER JOIN dbo.Products AS p ON so.ProductID = p.ProductID
        INNER JOIN AffectedSections AS a ON p.SectionID = a.SectionID
        GROUP BY p.SectionID
        HAVING COUNT(DISTINCT so.ProductID) >= 10
           AND SUM(so.Quantity) > 10
    )
    UPDATE s
    SET s.SectionInfo = CASE
        WHEN s.SectionInfo IS NULL OR LTRIM(RTRIM(s.SectionInfo)) = N''
            THEN N'У відділі продано більше 10 одиниць різних товарів'
        ELSE s.SectionInfo + N'. У відділі продано більше 10 одиниць різних товарів'
    END
    FROM dbo.StoreSections AS s
    INNER JOIN QualifyingSections AS q ON s.SectionID = q.SectionID
    WHERE ISNULL(s.SectionInfo, N'') NOT LIKE N'%У відділі продано більше 10 одиниць різних товарів%';
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_RegisterSale
    @ProductID INT,
    @ReceiptNo INT,
    @Quantity  INT,
    @StaffID   INT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @ErrMsg NVARCHAR(500);

    IF @ReceiptNo IS NULL OR @ReceiptNo <= 0
    BEGIN
        SET @ErrMsg = N'Помилка реєстрації продажу: номер чека (@ReceiptNo) повинен бути додатним цілим числом.';
        THROW 50001, @ErrMsg, 1;
    END;

    IF @Quantity IS NULL OR @Quantity <= 0
    BEGIN
        SET @ErrMsg = N'Помилка реєстрації продажу: кількість товару (@Quantity) має бути більшою за 0.';
        THROW 50001, @ErrMsg, 1;
    END;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @CurrentStock INT;
        DECLARE @ProductName  NVARCHAR(100);

        SELECT
            @CurrentStock = Quantity,
            @ProductName  = ProductName
        FROM dbo.Products WITH (UPDLOCK, HOLDLOCK)
        WHERE ProductID = @ProductID;

        IF @CurrentStock IS NULL
        BEGIN
            SET @ErrMsg = N'Товар з ідентифікатором #' + CAST(ISNULL(@ProductID, 0) AS NVARCHAR(15)) + N' не знайдено в каталозі.';
            THROW 50002, @ErrMsg, 1;
        END;

        IF @StaffID IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Staff WHERE StaffID = @StaffID)
        BEGIN
            SET @ErrMsg = N'Працівника (StaffID = #' + CAST(@StaffID AS NVARCHAR(15)) + N') не знайдено у довіднику персоналу.';
            THROW 50002, @ErrMsg, 1;
        END;

        IF @CurrentStock < @Quantity
        BEGIN
            SET @ErrMsg = N'Недостатньо товару «' + @ProductName + N'» на складі (доступно: '
                        + CAST(@CurrentStock AS NVARCHAR(15)) + N' од., запитано: '
                        + CAST(@Quantity AS NVARCHAR(15)) + N' од.).';
            THROW 50003, @ErrMsg, 1;
        END;

        DECLARE @SaleID INT;
        DECLARE @ActionType NVARCHAR(20);

        SELECT @SaleID = SaleID
        FROM dbo.SalesOrders
        WHERE ProductID = @ProductID AND ReceiptNo = @ReceiptNo;

        IF @SaleID IS NOT NULL
        BEGIN
            UPDATE dbo.SalesOrders
            SET Quantity = Quantity + @Quantity
            WHERE SaleID = @SaleID;

            SET @ActionType = N'UPDATED';
            PRINT N'Оновлено позицію в існуючому чеку #' + CAST(@ReceiptNo AS NVARCHAR(15))
                + N': додано +' + CAST(@Quantity AS NVARCHAR(15)) + N' од. товару «' + @ProductName + N'».';
        END
        ELSE
        BEGIN
            INSERT INTO dbo.SalesOrders (ReceiptNo, ProductID, StaffID, SaleDate, Quantity)
            VALUES (@ReceiptNo, @ProductID, @StaffID, CAST(GETDATE() AS DATE), @Quantity);

            SET @SaleID = SCOPE_IDENTITY();
            SET @ActionType = N'INSERTED';
            PRINT N'Додано нову позицію до чека #' + CAST(@ReceiptNo AS NVARCHAR(15))
                + N': «' + @ProductName + N'» у кількості ' + CAST(@Quantity AS NVARCHAR(15)) + N' од.';
        END;

        UPDATE dbo.Products
        SET Quantity = Quantity - @Quantity
        WHERE ProductID = @ProductID;

        DECLARE @RemainingStock INT = @CurrentStock - @Quantity;

        COMMIT TRANSACTION;

        PRINT N'Залишок товару на складі оновлено: ' + CAST(@RemainingStock AS NVARCHAR(15)) + N' од.';

        SELECT
            @SaleID         AS SaleID,
            @ReceiptNo      AS ReceiptNo,
            @ProductID      AS ProductID,
            @ProductName    AS ProductName,
            @ActionType     AS ActionType,
            @Quantity       AS SoldQuantity,
            @RemainingStock AS RemainingStock;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_InsertSection
    @NewSectionName NVARCHAR(50),
    @FloorNumber    INT = 1,
    @NewSectionInfo NVARCHAR(300) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CleanName NVARCHAR(50) = LTRIM(RTRIM(ISNULL(@NewSectionName, N'')));
    DECLARE @CleanInfo NVARCHAR(300) = NULLIF(LTRIM(RTRIM(@NewSectionInfo)), N'');
    DECLARE @ErrMsg    NVARCHAR(500);

    IF @CleanName = N''
    BEGIN
        SET @ErrMsg = N'Назва відділу (@NewSectionName) не може бути порожньою.';
        THROW 50004, @ErrMsg, 1;
    END;

    IF EXISTS (SELECT 1 FROM dbo.StoreSections WHERE SectionName = @CleanName)
    BEGIN
        SET @ErrMsg = N'Відділ із назвою «' + @CleanName + N'» вже існує в базі даних.';
        THROW 50004, @ErrMsg, 1;
    END;

    IF @FloorNumber IS NULL OR @FloorNumber < 1 OR @FloorNumber > 5
    BEGIN
        SET @ErrMsg = N'Некоректний номер поверху (' + ISNULL(CAST(@FloorNumber AS NVARCHAR(15)), N'NULL')
                    + N'). Допустиме значення поверху: від 1 до 5.';
        THROW 50005, @ErrMsg, 1;
    END;

    INSERT INTO dbo.StoreSections (SectionName, FloorNumber, SectionInfo)
    VALUES (@CleanName, CAST(@FloorNumber AS TINYINT), @CleanInfo);

    DECLARE @CreatedID INT = SCOPE_IDENTITY();
    PRINT N'Успішно додано відділ «' + @CleanName + N'» (SectionID = ' + CAST(@CreatedID AS NVARCHAR(15))
        + N', поверх ' + CAST(@FloorNumber AS NVARCHAR(10)) + N').';

    SELECT
        SectionID,
        SectionName,
        FloorNumber,
        SectionInfo
    FROM dbo.StoreSections
    WHERE SectionID = @CreatedID;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_MarkStockLevelBySection
    @SectionName NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CleanSectionName NVARCHAR(50) = LTRIM(RTRIM(ISNULL(@SectionName, N'')));
    DECLARE @ErrMsg           NVARCHAR(500);
    DECLARE @SectionID        INT;

    SELECT @SectionID = SectionID
    FROM dbo.StoreSections
    WHERE SectionName = @CleanSectionName;

    IF @SectionID IS NULL
    BEGIN
        SET @ErrMsg = N'Відділ «' + CASE WHEN @CleanSectionName = N'' THEN N'(порожньо)' ELSE @CleanSectionName END + N'» не знайдено в базі даних.';
        THROW 50006, @ErrMsg, 1;
    END;

    DECLARE @MinQty INT, @MaxQty INT, @TotalItems INT;

    SELECT
        @MinQty     = MIN(Quantity),
        @MaxQty     = MAX(Quantity),
        @TotalItems = COUNT(*)
    FROM dbo.Products
    WHERE SectionID = @SectionID;

    IF @TotalItems = 0
    BEGIN
        SET @ErrMsg = N'У відділі «' + @CleanSectionName + N'» наразі відсутні товари для оцінки залишків.';
        THROW 50006, @ErrMsg, 1;
    END;

    IF @MinQty = @MaxQty
    BEGIN
        SET @ErrMsg = N'Усі товари у відділі «' + @CleanSectionName + N'» мають однакову кількість ('
                    + CAST(@MinQty AS NVARCHAR(15)) + N' од.). Діапазон дорівнює нулю, поділ на групи неможливий.';
        THROW 50006, @ErrMsg, 1;
    END;

    DECLARE @Range     DECIMAL(12, 4) = CAST(@MaxQty - @MinQty AS DECIMAL(12, 4));
    DECLARE @LowBound  DECIMAL(12, 4) = @MinQty + 0.10 * @Range;
    DECLARE @HighBound DECIMAL(12, 4) = @MaxQty - 0.10 * @Range;

    UPDATE dbo.Products
    SET Description = CASE
        WHEN Description IS NULL OR LTRIM(RTRIM(Description)) = N'' THEN N'Мало товарів'
        ELSE Description + N'. Мало товарів'
    END
    WHERE SectionID = @SectionID
      AND Quantity <= @LowBound
      AND ISNULL(Description, N'') NOT LIKE N'%Мало товарів%';

    DECLARE @LowCount INT = @@ROWCOUNT;

    UPDATE dbo.Products
    SET Description = CASE
        WHEN Description IS NULL OR LTRIM(RTRIM(Description)) = N'' THEN N'Багато товарів'
        ELSE Description + N'. Багато товарів'
    END
    WHERE SectionID = @SectionID
      AND Quantity >= @HighBound
      AND ISNULL(Description, N'') NOT LIKE N'%Багато товарів%';

    DECLARE @HighCount INT = @@ROWCOUNT;

    PRINT N'Оброблено відділ «' + @CleanSectionName + N'»: MinQty = ' + CAST(@MinQty AS NVARCHAR(15))
        + N', MaxQty = ' + CAST(@MaxQty AS NVARCHAR(15))
        + N' (нижні 10%: <= ' + CAST(CAST(@LowBound AS DECIMAL(10, 2)) AS NVARCHAR(20))
        + N'; верхні 10%: >= ' + CAST(CAST(@HighBound AS DECIMAL(10, 2)) AS NVARCHAR(20)) + N').';
    PRINT N'Дописано позначок: "Мало товарів" — ' + CAST(@LowCount AS NVARCHAR(15))
        + N' зап., "Багато товарів" — ' + CAST(@HighCount AS NVARCHAR(15)) + N' зап.';

    SELECT
        @SectionID                       AS SectionID,
        @CleanSectionName                AS SectionName,
        @MinQty                          AS MinQty,
        @MaxQty                          AS MaxQty,
        CAST(@LowBound AS DECIMAL(10,2)) AS LowBound,
        CAST(@HighBound AS DECIMAL(10,2)) AS HighBound,
        @LowCount                        AS LowMarkedCount,
        @HighCount                       AS HighMarkedCount;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_AddProduct
    @SKU         VARCHAR(20),
    @ProductName NVARCHAR(100),
    @Price       DECIMAL(10, 2),
    @Quantity    INT = 0,
    @BrandID     INT,
    @SectionID   INT,
    @Description NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CleanSKU  VARCHAR(20)   = LTRIM(RTRIM(ISNULL(@SKU, '')));
    DECLARE @CleanName NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@ProductName, N'')));
    DECLARE @CleanDesc NVARCHAR(250) = NULLIF(LTRIM(RTRIM(@Description)), N'');
    DECLARE @ErrMsg    NVARCHAR(500);

    IF @CleanSKU = ''
    BEGIN
        SET @ErrMsg = N'Артикул товару (SKU) не може бути порожнім.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF @CleanName = N''
    BEGIN
        SET @ErrMsg = N'Назва товару не може бути порожньою.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF @Price IS NULL OR @Price <= 0
    BEGIN
        SET @ErrMsg = N'Ціна товару має бути більшою за 0 (отримано: ' + ISNULL(CAST(@Price AS NVARCHAR(25)), N'NULL') + N').';
        THROW 50007, @ErrMsg, 1;
    END;

    IF @Quantity IS NULL OR @Quantity < 0
    BEGIN
        SET @ErrMsg = N'Початковий залишок товару не може бути від''ємним (отримано: ' + ISNULL(CAST(@Quantity AS NVARCHAR(25)), N'NULL') + N').';
        THROW 50007, @ErrMsg, 1;
    END;

    IF EXISTS (SELECT 1 FROM dbo.Products WHERE SKU = @CleanSKU)
    BEGIN
        SET @ErrMsg = N'Товар із артикулом SKU «' + CAST(@CleanSKU AS NVARCHAR(20)) + N'» вже існує в каталозі.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.Brands WHERE BrandID = @BrandID)
    BEGIN
        SET @ErrMsg = N'Обраний бренд (BrandID = #' + ISNULL(CAST(@BrandID AS NVARCHAR(15)), N'NULL') + N') не знайдено.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.StoreSections WHERE SectionID = @SectionID)
    BEGIN
        SET @ErrMsg = N'Обраний відділ (SectionID = #' + ISNULL(CAST(@SectionID AS NVARCHAR(15)), N'NULL') + N') не знайдено.';
        THROW 50007, @ErrMsg, 1;
    END;

    INSERT INTO dbo.Products (SKU, ProductName, Price, Quantity, BrandID, SectionID, Description)
    VALUES (@CleanSKU, @CleanName, @Price, @Quantity, @BrandID, @SectionID, @CleanDesc);

    PRINT N'Успішно додано товар «' + @CleanName + N'» (SKU: ' + CAST(@CleanSKU AS NVARCHAR(20)) + N').';

    SELECT
        ProductID,
        SKU,
        ProductName,
        Price,
        Quantity,
        BrandID,
        SectionID,
        Description
    FROM dbo.Products
    WHERE SKU = @CleanSKU;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_UpdateProduct
    @ProductID   INT,
    @ProductName NVARCHAR(100),
    @Price       DECIMAL(10, 2),
    @Quantity    INT,
    @BrandID     INT,
    @SectionID   INT,
    @Description NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CleanName NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@ProductName, N'')));
    DECLARE @CleanDesc NVARCHAR(250) = NULLIF(LTRIM(RTRIM(@Description)), N'');
    DECLARE @ErrMsg    NVARCHAR(500);

    IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE ProductID = @ProductID)
    BEGIN
        SET @ErrMsg = N'Товар з ідентифікатором #' + CAST(ISNULL(@ProductID, 0) AS NVARCHAR(15)) + N' не знайдено.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF @CleanName = N''
    BEGIN
        SET @ErrMsg = N'Назва товару не може бути порожньою.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF @Price IS NULL OR @Price <= 0
    BEGIN
        SET @ErrMsg = N'Ціна товару має бути більшою за 0 (отримано: ' + ISNULL(CAST(@Price AS NVARCHAR(25)), N'NULL') + N').';
        THROW 50007, @ErrMsg, 1;
    END;

    IF @Quantity IS NULL OR @Quantity < 0
    BEGIN
        SET @ErrMsg = N'Залишок товару не може бути від''ємним (отримано: ' + ISNULL(CAST(@Quantity AS NVARCHAR(25)), N'NULL') + N').';
        THROW 50007, @ErrMsg, 1;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.Brands WHERE BrandID = @BrandID)
    BEGIN
        SET @ErrMsg = N'Обраний бренд (BrandID = #' + ISNULL(CAST(@BrandID AS NVARCHAR(15)), N'NULL') + N') не знайдено.';
        THROW 50007, @ErrMsg, 1;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.StoreSections WHERE SectionID = @SectionID)
    BEGIN
        SET @ErrMsg = N'Обраний відділ (SectionID = #' + ISNULL(CAST(@SectionID AS NVARCHAR(15)), N'NULL') + N') не знайдено.';
        THROW 50007, @ErrMsg, 1;
    END;

    UPDATE dbo.Products
    SET
        ProductName = @CleanName,
        Price       = @Price,
        Quantity    = @Quantity,
        BrandID     = @BrandID,
        SectionID   = @SectionID,
        Description = @CleanDesc
    WHERE ProductID = @ProductID;

    PRINT N'Оновлено товар «' + @CleanName + N'» (ID #' + CAST(@ProductID AS NVARCHAR(15)) + N', залишок: ' + CAST(@Quantity AS NVARCHAR(15)) + N' од.).';

    SELECT
        ProductID,
        SKU,
        ProductName,
        Price,
        Quantity,
        BrandID,
        SectionID,
        Description
    FROM dbo.Products
    WHERE ProductID = @ProductID;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_AddStaff
    @FullName    NVARCHAR(80),
    @Position    NVARCHAR(40) = N'Консультант',
    @HomeAddress NVARCHAR(100),
    @Phone       VARCHAR(20),
    @SectionID   INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CleanName    NVARCHAR(80)  = LTRIM(RTRIM(ISNULL(@FullName, N'')));
    DECLARE @CleanPos     NVARCHAR(40)  = LTRIM(RTRIM(ISNULL(@Position, N'')));
    DECLARE @CleanAddress NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@HomeAddress, N'')));
    DECLARE @CleanPhone   VARCHAR(20)   = LTRIM(RTRIM(ISNULL(@Phone, '')));
    DECLARE @ErrMsg       NVARCHAR(500);

    IF @CleanPos = N''
        SET @CleanPos = N'Консультант';

    IF @CleanName = N''
    BEGIN
        SET @ErrMsg = N'ПІБ працівника не може бути порожнім.';
        THROW 50008, @ErrMsg, 1;
    END;

    IF @CleanAddress = N''
    BEGIN
        SET @ErrMsg = N'Домашня адреса працівника не може бути порожньою.';
        THROW 50008, @ErrMsg, 1;
    END;

    IF @CleanPhone = ''
    BEGIN
        SET @ErrMsg = N'Номер телефону працівника не може бути порожнім.';
        THROW 50008, @ErrMsg, 1;
    END;

    IF EXISTS (SELECT 1 FROM dbo.Staff WHERE Phone = @CleanPhone)
    BEGIN
        SET @ErrMsg = N'Працівник із телефоном «' + CAST(@CleanPhone AS NVARCHAR(20)) + N'» вже зареєстрований у системі.';
        THROW 50008, @ErrMsg, 1;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.StoreSections WHERE SectionID = @SectionID)
    BEGIN
        SET @ErrMsg = N'Обраний відділ (SectionID = #' + ISNULL(CAST(@SectionID AS NVARCHAR(15)), N'NULL') + N') не знайдено.';
        THROW 50008, @ErrMsg, 1;
    END;

    INSERT INTO dbo.Staff (FullName, Position, HomeAddress, Phone, SectionID)
    VALUES (@CleanName, @CleanPos, @CleanAddress, @CleanPhone, @SectionID);

    DECLARE @CreatedID INT = SCOPE_IDENTITY();
    PRINT N'Додано працівника «' + @CleanName + N'» (' + @CleanPos + N', StaffID = #' + CAST(@CreatedID AS NVARCHAR(15)) + N').';

    SELECT
        StaffID,
        FullName,
        Position,
        HomeAddress,
        Phone,
        SectionID
    FROM dbo.Staff
    WHERE StaffID = @CreatedID;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_DeleteSection
    @SectionID INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @SectionName NVARCHAR(50);
    DECLARE @ErrMsg      NVARCHAR(500);

    SELECT @SectionName = SectionName
    FROM dbo.StoreSections
    WHERE SectionID = @SectionID;

    IF @SectionName IS NULL
    BEGIN
        SET @ErrMsg = N'Відділ з ідентифікатором #' + CAST(ISNULL(@SectionID, 0) AS NVARCHAR(15)) + N' не знайдено.';
        THROW 50009, @ErrMsg, 1;
    END;

    DECLARE @ProdCount INT = (SELECT COUNT(*) FROM dbo.Products WHERE SectionID = @SectionID);
    DECLARE @StaffCount INT = (SELECT COUNT(*) FROM dbo.Staff WHERE SectionID = @SectionID);

    IF @ProdCount > 0 OR @StaffCount > 0
    BEGIN
        SET @ErrMsg = N'Неможливо видалити відділ «' + @SectionName + N'», оскільки до нього прив''язано товари ('
                    + CAST(@ProdCount AS NVARCHAR(15)) + N') або працівників ('
                    + CAST(@StaffCount AS NVARCHAR(15)) + N').';
        THROW 50009, @ErrMsg, 1;
    END;

    DELETE FROM dbo.StoreSections
    WHERE SectionID = @SectionID;

    PRINT N'Видалено порожній відділ «' + @SectionName + N'» (SectionID = #' + CAST(@SectionID AS NVARCHAR(15)) + N').';

    SELECT
        @SectionID   AS SectionID,
        @SectionName AS SectionName;
END;
GO
