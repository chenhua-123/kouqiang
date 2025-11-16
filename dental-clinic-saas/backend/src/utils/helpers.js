const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const moment = require('moment');

// 生成UUID
const generateUUID = () => {
    return uuidv4();
};

// 生成带前缀的ID
const generateId = (prefix) => {
    return `${prefix}-${uuidv4()}`;
};

// 密码加密
const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
};

// 验证密码
const comparePassword = async (password, hashedPassword) => {
    return await bcrypt.compare(password, hashedPassword);
};

// 生成账单号
const generateInvoiceNumber = () => {
    const prefix = process.env.INVOICE_PREFIX || 'INV';
    const timestamp = moment().format('YYYYMMDDHHmmss');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
};

// 计算订阅结束日期
const calculateSubscriptionEndDate = (startDate, planType) => {
    const start = moment(startDate);
    switch (planType) {
        case 'monthly':
            return start.add(1, 'month').toDate();
        case 'quarterly':
            return start.add(3, 'months').toDate();
        case 'yearly':
            return start.add(1, 'year').toDate();
        default:
            return start.add(1, 'month').toDate();
    }
};

// 格式化日期
const formatDate = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
    return moment(date).format(format);
};

// 检查日期是否过期
const isExpired = (date) => {
    return moment().isAfter(moment(date));
};

// 脱敏手机号
const maskPhone = (phone) => {
    if (!phone) return '';
    return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
};

// 脱敏身份证
const maskIdCard = (idCard) => {
    if (!idCard) return '';
    return idCard.replace(/(\d{6})\d{8}(\d{4})/, '$1********$2');
};

// 验证手机号格式
const isValidPhone = (phone) => {
    return /^1[3-9]\d{9}$/.test(phone);
};

// 验证邮箱格式
const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// 生成随机字符串
const generateRandomString = (length = 32) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

module.exports = {
    generateUUID,
    generateId,
    hashPassword,
    comparePassword,
    generateInvoiceNumber,
    calculateSubscriptionEndDate,
    formatDate,
    isExpired,
    maskPhone,
    maskIdCard,
    isValidPhone,
    isValidEmail,
    generateRandomString
};
