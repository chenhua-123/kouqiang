# 快速开始指南

本指南帮助你在10分钟内快速启动口腔医院SaaS系统。

## 前置要求

在开始之前，请确保已安装以下软件：

- ✅ Node.js 18.x 或更高版本
- ✅ MySQL 5.7 或 8.0
- ✅ Redis 5.0 或更高版本
- ✅ Git
- ✅ 微信开发者工具（用于小程序）

## 步骤1: 克隆项目

```bash
git clone https://github.com/your-username/dental-clinic-saas.git
cd dental-clinic-saas
```

## 步骤2: 配置数据库

### 2.1 创建MySQL数据库

```bash
# 登录MySQL
mysql -u root -p

# 创建数据库
CREATE DATABASE dental_clinic_saas DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 退出MySQL
EXIT;
```

### 2.2 导入数据库结构

```bash
# 导入数据库表结构
mysql -u root -p dental_clinic_saas < database/schema.sql
```

### 2.3 验证数据库

```bash
mysql -u root -p dental_clinic_saas

# 查看表
SHOW TABLES;

# 应该看到以下表：
# - tenants
# - subscription_plans
# - subscriptions
# - invoices
# - users
# - doctors
# - patients
# - services
# - schedules
# - appointments
# - payments
# - system_configs
# - operation_logs
```

## 步骤3: 启动Redis

```bash
# 启动Redis服务
redis-server

# 或者在后台启动
redis-server --daemonize yes

# 验证Redis是否运行
redis-cli ping
# 应该返回: PONG
```

## 步骤4: 配置后端服务

### 4.1 安装依赖

```bash
cd backend
npm install
```

### 4.2 配置环境变量

```bash
# 复制环境变量示例文件
cp .env.example .env

# 编辑环境变量
vim .env
```

**最小配置示例**（用于本地开发）：

```env
# 服务器配置
NODE_ENV=development
PORT=3000
API_BASE_URL=http://localhost:3000

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=dental_clinic_saas
DB_CONNECTION_LIMIT=10

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# JWT配置
JWT_SECRET=your_super_secret_key_at_least_32_characters_long
JWT_EXPIRES_IN=7d

# 微信小程序配置（暂时可以留空）
WECHAT_APPID=
WECHAT_SECRET=

# 超级管理员密码
SUPER_ADMIN_PASSWORD=Admin@123
DEFAULT_TRIAL_DAYS=30
```

### 4.3 启动后端服务

```bash
# 开发模式（自动重启）
npm run dev

# 或生产模式
npm start
```

成功启动后，你应该看到：

```
✅ 数据库连接成功
✅ Redis连接成功
==================================================
🚀 口腔医院SaaS系统后端服务启动成功
==================================================
📡 服务地址: http://localhost:3000
🌍 运行环境: development
⏰ 启动时间: 2024-01-15 10:00:00
==================================================
```

### 4.4 测试API

在浏览器打开 http://localhost:3000/api/health

应该看到：

```json
{
  "success": true,
  "message": "API服务运行正常",
  "timestamp": "2024-01-15T10:00:00.000Z"
}
```

## 步骤5: 启动管理后台（可选）

### 5.1 安装依赖

```bash
cd ../admin-web
npm install
```

### 5.2 配置API地址

编辑 `src/utils/request.js` 或配置文件：

```javascript
const API_BASE_URL = 'http://localhost:3000/api';
```

### 5.3 启动开发服务器

```bash
npm start
```

访问 http://localhost:3001

## 步骤6: 配置微信小程序

### 6.1 注册微信小程序

1. 访问 [微信公众平台](https://mp.weixin.qq.com/)
2. 注册小程序账号
3. 获取AppID和AppSecret

### 6.2 配置小程序

编辑 `miniprogram/app.js`：

```javascript
App({
  globalData: {
    apiBase: 'http://localhost:3000/api', // 本地测试
    // apiBase: 'https://api.yourdomain.com/api', // 线上环境
    tenantId: 'tenant-demo' // 使用演示租户
  }
});
```

### 6.3 启动小程序

1. 打开微信开发者工具
2. 导入项目，选择 `miniprogram` 目录
3. 填写AppID
4. 点击"编译"

**注意**: 本地开发时需要在微信开发者工具中：
- 设置 > 项目设置 > 勾选"不校验合法域名"

## 步骤7: 创建第一个租户

### 方法1: 使用API

```bash
curl -X POST http://localhost:3000/api/tenants/register \
  -H "Content-Type: application/json" \
  -d '{
    "tenant_name": "测试口腔诊所",
    "contact_name": "张医生",
    "contact_phone": "13800138000",
    "contact_email": "test@dental.com",
    "address": "北京市朝阳区测试路123号",
    "password": "Test@123456"
  }'
```

### 方法2: 使用数据库

数据库已经包含一个演示租户：

- 租户ID: `tenant-demo`
- 用户名: 管理员账号（通过contact_phone登录）
- 密码: 在注册时设置

### 方法3: 使用超级管理后台

1. 登录超级管理后台
2. 使用超级管理员账号：
   - 用户名: `superadmin`
   - 密码: `Admin@123`（默认密码，请修改）
3. 点击"新增租户"

## 步骤8: 测试完整流程

### 8.1 登录管理后台

1. 访问 http://localhost:3001
2. 使用租户管理员账号登录
3. 查看数据概览

### 8.2 添加医生

1. 进入"医生管理"
2. 点击"新增医生"
3. 填写医生信息并保存

### 8.3 设置排班

1. 进入"排班管理"
2. 选择医生
3. 设置工作时间段

### 8.4 小程序预约测试

1. 打开微信小程序
2. 选择医生
3. 选择时间
4. 提交预约

## 常见问题解决

### 问题1: 数据库连接失败

**错误信息**: `❌ 数据库连接失败: Access denied for user`

**解决方案**:
```bash
# 检查MySQL是否运行
sudo systemctl status mysql

# 检查用户名密码是否正确
mysql -u root -p

# 检查.env文件中的DB_配置
```

### 问题2: Redis连接失败

**错误信息**: `❌ Redis连接错误: ECONNREFUSED`

**解决方案**:
```bash
# 检查Redis是否运行
redis-cli ping

# 启动Redis
redis-server

# 检查.env文件中的REDIS_配置
```

### 问题3: 端口被占用

**错误信息**: `Error: listen EADDRINUSE: address already in use :::3000`

**解决方案**:
```bash
# 查找占用端口的进程
lsof -i :3000

# 或者
netstat -tlnp | grep 3000

# 终止进程
kill -9 <PID>

# 或者修改.env中的PORT配置
```

### 问题4: npm install失败

**解决方案**:
```bash
# 清除npm缓存
npm cache clean --force

# 删除node_modules
rm -rf node_modules package-lock.json

# 重新安装
npm install

# 或使用国内镜像
npm config set registry https://registry.npmmirror.com
npm install
```

### 问题5: 微信小程序请求失败

**错误信息**: `request:fail url not in domain list`

**解决方案**:
1. 微信开发者工具 > 详情 > 本地设置
2. 勾选"不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书"

### 问题6: JWT token过期

**解决方案**:
```javascript
// 清除本地存储的token
localStorage.removeItem('token');
localStorage.removeItem('userInfo');

// 重新登录
```

## 下一步

恭喜！你已经成功启动了口腔医院SaaS系统。

接下来你可以：

1. **阅读详细文档**
   - [系统架构设计](./architecture.md)
   - [API接口文档](./api-documentation.md)
   - [部署指南](./tencent-cloud-deployment.md)

2. **定制系统**
   - 修改品牌颜色和Logo
   - 添加自定义功能
   - 配置支付接口

3. **部署到生产环境**
   - 参考[腾讯云部署指南](./tencent-cloud-deployment.md)
   - 配置域名和SSL证书
   - 配置微信小程序合法域名

4. **测试完整功能**
   - 创建多个租户测试隔离性
   - 测试订阅过期和续费
   - 测试支付流程

## 获取帮助

如遇到问题：

1. 查看日志文件
   ```bash
   # 后端日志
   pm2 logs dental-api

   # 或查看控制台输出
   ```

2. 检查配置文件
   - .env文件配置是否正确
   - 数据库连接信息
   - Redis连接信息

3. 联系技术支持
   - Email: support@example.com
   - GitHub Issues: [提交问题](https://github.com/your-repo/issues)

---

**祝你使用愉快！🎉**
