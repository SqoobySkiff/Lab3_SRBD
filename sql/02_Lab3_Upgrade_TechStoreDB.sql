USE TechStoreDB;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

CREATE OR ALTER FUNCTION dbo.fn_CountProductsCheaperThan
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
