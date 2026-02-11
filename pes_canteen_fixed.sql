-- Fixed and importable SQL for pes_canteen_project
-- Changes made vs original:
-- 1) Menu_items: make menuitem_id AUTO_INCREMENT primary key (single-column PK)
-- 2) Order: rename timestamp -> updated_at, keep created_at, set default status 'Pending'
-- 3) Order_items: reference menuitem_id only (nullable) and keep canteen_id as data column
-- 4) Adjust triggers and procedure to work with new menuitem_id FK

DROP DATABASE IF EXISTS pes_canteen_project;
CREATE DATABASE pes_canteen_project;
USE pes_canteen_project;

-- Table: Customer
CREATE TABLE Customer (
    user_id INT AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    PRIMARY KEY (user_id)
);

-- Table: Owner
CREATE TABLE Owner (
    owner_id INT AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    mail VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    PRIMARY KEY (owner_id)
);

-- Table: Canteen
CREATE TABLE Canteen (
    canteen_id INT AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    rating DECIMAL(3, 2) DEFAULT 0.00,
    PRIMARY KEY (canteen_id)
);

-- Junction Table: Ownership
CREATE TABLE Ownership (
    canteen_id INT,
    owner_id INT,
    PRIMARY KEY (canteen_id, owner_id),
    FOREIGN KEY (canteen_id) REFERENCES Canteen(canteen_id) ON DELETE CASCADE,
    FOREIGN KEY (owner_id) REFERENCES Owner(owner_id) ON DELETE CASCADE
);

-- Table: Canteen_Cuisine
CREATE TABLE Canteen_Cuisine (
    canteen_id INT,
    cuisine VARCHAR(100),
    PRIMARY KEY (canteen_id, cuisine),
    FOREIGN KEY (canteen_id) REFERENCES Canteen(canteen_id) ON DELETE CASCADE
);

-- Table: Menu_items (changed to single-column AUTO_INCREMENT PK)
CREATE TABLE Menu_items (
    menuitem_id INT AUTO_INCREMENT,
    canteen_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (menuitem_id),
    FOREIGN KEY (canteen_id) REFERENCES Canteen(canteen_id) ON DELETE CASCADE
);

-- Table: `Order` (adjusted columns; created_at & updated_at)
CREATE TABLE `Order` (
    order_id INT AUTO_INCREMENT,
    user_id INT NULL,
    canteen_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status ENUM('Pending', 'Preparing', 'Ready', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
    total_price DECIMAL(10, 2) DEFAULT 0.00,
    PRIMARY KEY (order_id),
    FOREIGN KEY (user_id) REFERENCES Customer(user_id) ON DELETE SET NULL,
    FOREIGN KEY (canteen_id) REFERENCES Canteen(canteen_id) ON DELETE SET NULL
);

-- Table: Order_items (reference menuitem_id only; allow NULL for menuitem_id to permit ON DELETE SET NULL)
CREATE TABLE Order_items (
    order_id INT,
    orderitem_id INT,
    menuitem_id INT NULL,
    canteen_id INT,
    quantity INT NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (order_id, orderitem_id),
    FOREIGN KEY (order_id) REFERENCES `Order`(order_id) ON DELETE CASCADE,
    FOREIGN KEY (menuitem_id) REFERENCES Menu_items(menuitem_id) ON DELETE SET NULL
);

-- --------------------------------------------------------------------------------
-- Seed data (keeps IDs compatible where explicit menuitem_id values were present)
-- --------------------------------------------------------------------------------

-- Insert Customers (4 total)
INSERT INTO Customer (name, email, phone, password) VALUES
('Arjun Sharma', 'arjun.s@example.com', '9876543210', 'pass123'),
('Priya Singh', 'priya.s@example.com', '8765432109', 'pass456'),
('Rohan Mehta', 'rohan.m@example.com', '7654321098', 'pass789'),
('Aisha Khan', 'aisha.k@example.com', '9123456789', 'newpass123');

-- Insert Owners (2 total)
INSERT INTO Owner (name, mail, phone, password) VALUES
('Vikram Batra', 'vikram.b@canteen.com', '9988776655', 'ownerpass1'),
('Sunita Williams', 'sunita.w@canteen.com', '8877665544', 'ownerpass2');

-- Insert Canteens (3 total)
INSERT INTO Canteen (name, location, rating) VALUES
('GJBC Cafeteria', 'G Block, Ground Floor', 4.5),
('BE Block', 'B Block, 13th Floor', 4.2),
('Snacks Shop', 'GJBC, 1st Floor', 3.8);

-- Insert Ownership (4 records)
INSERT INTO Ownership (canteen_id, owner_id) VALUES
(1, 1),
(2, 2),
(3, 1),
(3, 2);

-- Insert Canteen Cuisines (8 records)
INSERT INTO Canteen_Cuisine (canteen_id, cuisine) VALUES
(1, 'North Indian'),
(1, 'South Indian'),
(1, 'Snacks'),
(2, 'Italian'),
(2, 'Continental'),
(2, 'Beverages'),
(3, 'Chats'),
(3, 'Juices');

-- Insert Menu Items (explicit menuitem_id to keep original IDs)
INSERT INTO Menu_items (menuitem_id, canteen_id, name, description, price) VALUES
(1, 1, 'Masala Dosa', 'Crispy dosa with potato filling', 60.00),
(2, 1, 'Chole Bhature', 'Spicy chickpeas with fried bread', 80.00),
(3, 2, 'Veg Pasta', 'Pasta in white sauce with veggies', 120.00),
(4, 2, 'Cold Coffee', 'Classic cold coffee with ice cream', 70.00),
(5, 3, 'Pani Puri', 'Crispy spheres filled with spicy water, potatoes, and chickpeas', 50.00),
(6, 3, 'Bhel Puri', 'Puffed rice mixed with onions, potatoes, and tangy chutneys', 45.00),
(7, 3, 'Watermelon Juice', 'Freshly squeezed watermelon juice, served chilled', 60.00),
(8, 3, 'Orange Juice', 'Freshly squeezed orange juice', 55.00);

-- Insert Orders (3 total)
INSERT INTO `Order` (user_id, canteen_id, status, total_price) VALUES
(1, 1, 'Completed', 260.00), -- Arjun's order
(2, 2, 'Preparing', 400.00), -- Priya's order
(4, 3, 'Pending', 150.00);   -- Aisha's order

-- Insert Order Items (Final State)
-- Order 1 (Total: 260.00)
INSERT INTO Order_items (order_id, orderitem_id, menuitem_id, canteen_id, quantity, subtotal) VALUES
(1, 1, 1, 1, 2, 120.00), -- 2 Masala Dosas
(1, 2, 2, 1, 1, 80.00),  -- 1 Chole Bhature
(1, 3, 1, 1, 1, 60.00);  -- 1 Masala Dosa (added later)

-- Order 2 (Total: 400.00)
INSERT INTO Order_items (order_id, orderitem_id, menuitem_id, canteen_id, quantity, subtotal) VALUES
(2, 1, 4, 2, 3, 210.00), -- 3 Cold Coffees (menuitem_id 4)
(2, 2, 3, 2, 1, 120.00), -- 1 Veg Pasta (menuitem_id 3)
(2, 3, 4, 2, 1, 70.00);  -- 1 Cold Coffee (added later)

-- Order 3 (Aisha's order, Total: 150.00)
INSERT INTO Order_items (order_id, orderitem_id, menuitem_id, canteen_id, quantity, subtotal) VALUES
(3, 1, 5, 3, 3, 150.00); -- 3 Pani Puris (menuitem_id 5)

-- --------------------------------------------------------------------------------
-- Triggers (update order total after changes in Order_items)
-- --------------------------------------------------------------------------------

DROP TRIGGER IF EXISTS UpdateOrderTotalPrice_AFTER_INSERT;
DROP TRIGGER IF EXISTS UpdateOrderTotalPrice_AFTER_UPDATE;
DROP TRIGGER IF EXISTS UpdateOrderTotalPrice_AFTER_DELETE;

DELIMITER $$

CREATE TRIGGER UpdateOrderTotalPrice_AFTER_INSERT
AFTER INSERT ON Order_items
FOR EACH ROW
BEGIN
    UPDATE `Order`
    SET total_price = (
        SELECT COALESCE(SUM(subtotal), 0)
        FROM Order_items
        WHERE order_id = NEW.order_id
    )
    WHERE order_id = NEW.order_id;
END$$

CREATE TRIGGER UpdateOrderTotalPrice_AFTER_UPDATE
AFTER UPDATE ON Order_items
FOR EACH ROW
BEGIN
    UPDATE `Order`
    SET total_price = (
        SELECT COALESCE(SUM(subtotal), 0)
        FROM Order_items
        WHERE order_id = NEW.order_id
    )
    WHERE order_id = NEW.order_id;
END$$

CREATE TRIGGER UpdateOrderTotalPrice_AFTER_DELETE
AFTER DELETE ON Order_items
FOR EACH ROW
BEGIN
    UPDATE `Order`
    SET total_price = (
        SELECT COALESCE(SUM(subtotal), 0)
        FROM Order_items
        WHERE order_id = OLD.order_id
    )
    WHERE order_id = OLD.order_id;
END$$

-- Function: GetCanteenTotalRevenue
CREATE FUNCTION GetCanteenTotalRevenue(canteenId INT)
RETURNS DECIMAL(12, 2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE totalRevenue DECIMAL(12, 2);

    SELECT SUM(total_price) INTO totalRevenue
    FROM `Order`
    WHERE canteen_id = canteenId AND status = 'Completed';
    
    IF totalRevenue IS NULL THEN
        SET totalRevenue = 0.00;
    END IF;

    RETURN totalRevenue;
END$$

-- Procedure: PlaceNewOrder (expects JSON array of {menuitem_id, quantity})
CREATE PROCEDURE PlaceNewOrder(
    IN p_user_id INT,
    IN p_canteen_id INT,
    IN p_items_json JSON
)
BEGIN
    DECLARE new_order_id INT;
    DECLARE item_count INT DEFAULT 0;
    DECLARE current_item_id INT DEFAULT 1;
    DECLARE v_menu_item_id INT;
    DECLARE v_quantity INT;
    DECLARE v_price DECIMAL(10, 2);
    DECLARE v_subtotal DECIMAL(10, 2);
    
    START TRANSACTION;
    
    INSERT INTO `Order` (user_id, canteen_id, status)
    VALUES (p_user_id, p_canteen_id, 'Pending');
    
    SET new_order_id = LAST_INSERT_ID();
    
    SET item_count = JSON_LENGTH(p_items_json);
    
    WHILE current_item_id <= item_count DO
        SET v_menu_item_id = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', current_item_id - 1, '].menuitem_id')));
        SET v_quantity = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', current_item_id - 1, '].quantity')));
        
        SELECT price, canteen_id INTO v_price, @v_db_canteen_id FROM Menu_items WHERE menuitem_id = v_menu_item_id;
        
        SET v_subtotal = v_price * v_quantity;
        
        INSERT INTO Order_items (order_id, orderitem_id, menuitem_id, canteen_id, quantity, subtotal)
        VALUES (new_order_id, current_item_id, v_menu_item_id, p_canteen_id, v_quantity, v_subtotal);
        
        SET current_item_id = current_item_id + 1;
    END WHILE;
    
    COMMIT;
    
END$$

DELIMITER ;
