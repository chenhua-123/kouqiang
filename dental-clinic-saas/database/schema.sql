-- ============================================
-- 口腔医院SaaS系统数据库设计
-- 多租户架构 (Multi-Tenant Architecture)
-- ============================================

-- 1. 租户表 (SaaS平台的客户/商家)
CREATE TABLE tenants (
    id VARCHAR(36) PRIMARY KEY,
    tenant_name VARCHAR(100) NOT NULL COMMENT '租户名称（诊所名称）',
    contact_name VARCHAR(50) NOT NULL COMMENT '联系人姓名',
    contact_phone VARCHAR(20) NOT NULL COMMENT '联系电话',
    contact_email VARCHAR(100) COMMENT '联系邮箱',
    address VARCHAR(200) COMMENT '诊所地址',
    logo_url VARCHAR(255) COMMENT '诊所Logo',
    status ENUM('active', 'suspended', 'expired', 'trial') DEFAULT 'trial' COMMENT '状态：激活/暂停/过期/试用',
    trial_end_date DATETIME COMMENT '试用结束日期',
    subscription_end_date DATETIME COMMENT '订阅结束日期',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_subscription_end (subscription_end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='租户表';

-- 2. 订阅套餐表
CREATE TABLE subscription_plans (
    id VARCHAR(36) PRIMARY KEY,
    plan_name VARCHAR(50) NOT NULL COMMENT '套餐名称',
    plan_type ENUM('monthly', 'quarterly', 'yearly') NOT NULL COMMENT '套餐类型',
    price DECIMAL(10, 2) NOT NULL COMMENT '价格',
    max_doctors INT DEFAULT 10 COMMENT '最大医生数量',
    max_appointments_per_month INT DEFAULT 1000 COMMENT '每月最大预约数',
    features JSON COMMENT '功能特性',
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订阅套餐表';

-- 3. 订阅记录表
CREATE TABLE subscriptions (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) NOT NULL,
    plan_id VARCHAR(36) NOT NULL,
    start_date DATETIME NOT NULL,
    end_date DATETIME NOT NULL,
    status ENUM('active', 'expired', 'cancelled') DEFAULT 'active',
    auto_renew BOOLEAN DEFAULT TRUE COMMENT '是否自动续费',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES subscription_plans(id),
    INDEX idx_tenant (tenant_id),
    INDEX idx_end_date (end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订阅记录表';

-- 4. 账单表
CREATE TABLE invoices (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) NOT NULL,
    subscription_id VARCHAR(36),
    invoice_number VARCHAR(50) UNIQUE NOT NULL COMMENT '账单号',
    amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'paid', 'overdue', 'cancelled') DEFAULT 'pending',
    due_date DATETIME NOT NULL,
    paid_at DATETIME,
    payment_method VARCHAR(50) COMMENT '支付方式',
    transaction_id VARCHAR(100) COMMENT '交易ID',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id),
    INDEX idx_tenant (tenant_id),
    INDEX idx_status (status),
    INDEX idx_due_date (due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='账单表';

-- 5. 用户表 (统一的用户表，支持多角色)
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) COMMENT '所属租户ID，超级管理员为NULL',
    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    real_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    avatar_url VARCHAR(255),
    role ENUM('super_admin', 'tenant_admin', 'doctor', 'nurse', 'patient') NOT NULL,
    openid VARCHAR(100) COMMENT '微信openid',
    unionid VARCHAR(100) COMMENT '微信unionid',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_username_tenant (username, tenant_id),
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id),
    INDEX idx_openid (openid),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 6. 医生信息表
CREATE TABLE doctors (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    tenant_id VARCHAR(36) NOT NULL,
    title VARCHAR(50) COMMENT '职称',
    specialties VARCHAR(255) COMMENT '专长',
    introduction TEXT COMMENT '简介',
    years_of_experience INT COMMENT '从业年限',
    education VARCHAR(255) COMMENT '学历',
    certifications TEXT COMMENT '资质证书',
    consultation_fee DECIMAL(10, 2) DEFAULT 0 COMMENT '挂号费',
    avatar_url VARCHAR(255),
    is_available BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id),
    INDEX idx_available (is_available)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='医生信息表';

-- 7. 患者信息表
CREATE TABLE patients (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    tenant_id VARCHAR(36) NOT NULL,
    id_card VARCHAR(18) COMMENT '身份证号',
    gender ENUM('male', 'female', 'other') COMMENT '性别',
    birth_date DATE COMMENT '出生日期',
    address VARCHAR(255) COMMENT '地址',
    emergency_contact VARCHAR(50) COMMENT '紧急联系人',
    emergency_phone VARCHAR(20) COMMENT '紧急联系电话',
    allergies TEXT COMMENT '过敏史',
    medical_history TEXT COMMENT '病史',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id),
    INDEX idx_id_card (id_card)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='患者信息表';

-- 8. 医疗服务项目表
CREATE TABLE services (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) NOT NULL,
    service_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) COMMENT '分类：洗牙、补牙、拔牙、矫正等',
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    duration INT COMMENT '预计时长（分钟）',
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='医疗服务项目表';

-- 9. 医生排班表
CREATE TABLE schedules (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    schedule_date DATE NOT NULL,
    time_slot_start TIME NOT NULL,
    time_slot_end TIME NOT NULL,
    max_appointments INT DEFAULT 1 COMMENT '该时段最大预约数',
    booked_count INT DEFAULT 0 COMMENT '已预约数',
    status ENUM('available', 'full', 'cancelled') DEFAULT 'available',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id),
    INDEX idx_doctor_date (doctor_id, schedule_date),
    INDEX idx_date (schedule_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='医生排班表';

-- 10. 预约表
CREATE TABLE appointments (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) NOT NULL,
    patient_id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    schedule_id VARCHAR(36),
    service_id VARCHAR(36),
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show') DEFAULT 'pending',
    queue_number INT COMMENT '排队号',
    symptoms TEXT COMMENT '症状描述',
    diagnosis TEXT COMMENT '诊断',
    treatment TEXT COMMENT '治疗方案',
    notes TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (schedule_id) REFERENCES schedules(id),
    FOREIGN KEY (service_id) REFERENCES services(id),
    INDEX idx_tenant (tenant_id),
    INDEX idx_patient (patient_id),
    INDEX idx_doctor_date (doctor_id, appointment_date),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预约表';

-- 11. 支付记录表
CREATE TABLE payments (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) NOT NULL,
    patient_id VARCHAR(36),
    appointment_id VARCHAR(36),
    payment_type ENUM('consultation', 'treatment', 'subscription', 'other') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM('wechat', 'alipay', 'bank_card', 'cash') NOT NULL,
    transaction_id VARCHAR(100) COMMENT '第三方交易ID',
    status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    paid_at DATETIME,
    refunded_at DATETIME,
    refund_reason VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (appointment_id) REFERENCES appointments(id),
    INDEX idx_tenant (tenant_id),
    INDEX idx_patient (patient_id),
    INDEX idx_transaction (transaction_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='支付记录表';

-- 12. 系统配置表
CREATE TABLE system_configs (
    id VARCHAR(36) PRIMARY KEY,
    tenant_id VARCHAR(36) COMMENT '租户ID，NULL表示全局配置',
    config_key VARCHAR(100) NOT NULL,
    config_value TEXT,
    description VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE KEY unique_config (tenant_id, config_key),
    INDEX idx_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统配置表';

-- 13. 操作日志表
CREATE TABLE operation_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tenant_id VARCHAR(36),
    user_id VARCHAR(36),
    operation_type VARCHAR(50) NOT NULL,
    operation_desc VARCHAR(255),
    ip_address VARCHAR(50),
    user_agent VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_tenant_time (tenant_id, created_at),
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作日志表';

-- ============================================
-- 初始化数据
-- ============================================

-- 插入默认订阅套餐
INSERT INTO subscription_plans (id, plan_name, plan_type, price, max_doctors, max_appointments_per_month, features) VALUES
('plan-001', '基础版', 'monthly', 299.00, 5, 500, '{"features": ["基础预约", "患者管理", "排班管理"]}'),
('plan-002', '专业版', 'monthly', 599.00, 15, 2000, '{"features": ["基础预约", "患者管理", "排班管理", "数据统计", "营销工具"]}'),
('plan-003', '企业版', 'monthly', 1299.00, 50, 10000, '{"features": ["基础预约", "患者管理", "排班管理", "数据统计", "营销工具", "多门店管理", "API接口"]}'),
('plan-004', '基础版-年付', 'yearly', 2990.00, 5, 500, '{"features": ["基础预约", "患者管理", "排班管理"], "discount": "两个月免费"}'),
('plan-005', '专业版-年付', 'yearly', 5990.00, 15, 2000, '{"features": ["基础预约", "患者管理", "排班管理", "数据统计", "营销工具"], "discount": "两个月免费"}');

-- 插入超级管理员账号（密码：Admin@123，需要使用bcrypt加密）
INSERT INTO users (id, tenant_id, username, password, real_name, role, status) VALUES
('user-super-admin', NULL, 'superadmin', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '超级管理员', 'super_admin', 'active');

-- 插入演示租户
INSERT INTO tenants (id, tenant_name, contact_name, contact_phone, contact_email, status, trial_end_date) VALUES
('tenant-demo', '演示口腔诊所', '张医生', '13800138000', 'demo@dental.com', 'trial', DATE_ADD(NOW(), INTERVAL 30 DAY));
