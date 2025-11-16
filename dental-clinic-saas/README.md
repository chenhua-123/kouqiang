# 口腔医院SaaS管理系统

## 项目简介

这是一个完整的企业级SaaS多租户口腔医院管理系统，采用微信小程序 + Web管理后台的架构，支持按月订阅收费模式。

### 核心特性

✅ **多租户架构** - 支持多个诊所独立使用，数据完全隔离
✅ **订阅收费管理** - 按月/季/年收费，自动处理过期和续费
✅ **在线预约** - 患者通过小程序预约，实时排队管理
✅ **医生管理** - 医生信息、排班、预约统计
✅ **支付集成** - 支持微信支付、支付宝支付
✅ **数据统计** - 完整的数据报表和可视化
✅ **权限控制** - 多角色权限管理（超级管理员、租户管理员、医生、患者）
✅ **腾讯云部署** - 完整的腾讯云服务部署方案

---

## 技术栈

### 后端
- **语言**: Node.js 18+
- **框架**: Express.js
- **数据库**: MySQL 5.7/8.0
- **缓存**: Redis 5.0+
- **认证**: JWT
- **定时任务**: node-schedule
- **进程管理**: PM2

### 前端

#### 微信小程序
- 微信小程序原生开发
- WXML + WXSS + JavaScript

#### 管理后台 (React)
- React 18
- Ant Design 5
- React Router 6
- Axios
- ECharts

### 云服务（腾讯云）
- 云服务器 CVM
- 云数据库 MySQL
- 云数据库 Redis
- 对象存储 COS
- 内容分发网络 CDN
- 短信服务 SMS

---

## 项目结构

```
dental-clinic-saas/
├── backend/                    # 后端API服务
│   ├── src/
│   │   ├── config/            # 配置文件
│   │   │   ├── database.js    # 数据库配置
│   │   │   └── redis.js       # Redis配置
│   │   ├── middleware/        # 中间件
│   │   │   ├── auth.js        # 认证中间件
│   │   │   └── tenant.js      # 租户验证中间件
│   │   ├── services/          # 业务逻辑层
│   │   │   ├── tenantService.js        # 租户管理
│   │   │   ├── subscriptionService.js  # 订阅管理
│   │   │   ├── paymentService.js       # 支付服务
│   │   │   └── appointmentService.js   # 预约服务
│   │   ├── controllers/       # 控制器
│   │   ├── routes/            # 路由
│   │   └── utils/             # 工具函数
│   ├── package.json
│   ├── server.js              # 主入口
│   └── .env.example           # 环境变量示例
│
├── miniprogram/               # 微信小程序
│   ├── pages/                 # 页面
│   │   ├── index/            # 首页
│   │   ├── doctors/          # 医生列表
│   │   ├── appointment/      # 预约页面
│   │   └── my/               # 个人中心
│   ├── utils/                 # 工具函数
│   │   └── api.js            # API请求封装
│   ├── app.js                 # 小程序入口
│   └── app.json               # 小程序配置
│
├── admin-web/                 # 医院管理后台
│   ├── src/
│   │   ├── pages/            # 页面组件
│   │   │   ├── Dashboard.jsx      # 数据概览
│   │   │   ├── Doctor/            # 医生管理
│   │   │   ├── Appointment/       # 预约管理
│   │   │   ├── Patient/           # 患者管理
│   │   │   └── Subscription/      # 订阅管理
│   │   ├── components/       # 公共组件
│   │   └── App.jsx           # 应用入口
│   └── package.json
│
├── super-admin-web/           # SaaS平台超级管理后台
│   ├── src/
│   │   └── pages/
│   │       └── TenantManage.jsx   # 租户管理
│   └── package.json
│
├── database/                  # 数据库
│   └── schema.sql            # 数据库结构
│
├── docs/                      # 文档
│   └── tencent-cloud-deployment.md  # 腾讯云部署指南
│
└── README.md                  # 项目说明
```

---

## 功能模块

### 1. 多租户管理（SaaS核心）
- ✅ 租户注册和创建
- ✅ 租户信息管理
- ✅ 订阅套餐管理（基础版、专业版、企业版）
- ✅ 自动订阅续费
- ✅ 欠费自动停用
- ✅ 租户数据完全隔离

### 2. 患者端功能（微信小程序）
- ✅ 微信一键登录
- ✅ 查看医生列表和详情
- ✅ 在线预约挂号
- ✅ 查看预约记录
- ✅ 排队查询
- ✅ 在线支付（微信支付/支付宝）
- ✅ 个人信息管理

### 3. 医院管理后台
- ✅ 数据概览和统计图表
- ✅ 医生信息管理
- ✅ 医生排班管理
- ✅ 预约管理（确认、取消、完成）
- ✅ 患者信息管理
- ✅ 服务项目管理
- ✅ 财务管理
- ✅ 订阅续费

### 4. 超级管理后台（SaaS平台管理）
- ✅ 租户列表和管理
- ✅ 暂停/激活租户
- ✅ 查看租户统计数据
- ✅ 订阅计划管理
- ✅ 账单管理
- ✅ 平台数据统计

### 5. 支付功能
- ✅ 微信支付（小程序支付）
- ✅ 支付宝支付
- ✅ 支付回调处理
- ✅ 退款功能
- ✅ 支付记录查询

---

## 快速开始

### 1. 环境要求

- Node.js 18+
- MySQL 5.7/8.0
- Redis 5.0+
- 微信小程序开发者工具

### 2. 后端部署

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑.env文件，填写数据库、Redis、微信等配置

# 初始化数据库
mysql -u root -p < ../database/schema.sql

# 启动服务
npm start

# 或使用PM2
pm2 start server.js --name dental-api
```

### 3. 微信小程序部署

```bash
# 进入小程序目录
cd miniprogram

# 修改配置
# 编辑 app.js 中的 apiBase 为你的API地址

# 使用微信开发者工具打开项目
# 上传代码并提交审核
```

### 4. 管理后台部署

```bash
# 进入管理后台目录
cd admin-web

# 安装依赖
npm install

# 开发模式
npm start

# 生产构建
npm run build
```

---

## 数据库设计

### 核心表结构

#### 1. tenants (租户表)
存储诊所（租户）的基本信息，包括订阅状态、到期时间等。

#### 2. subscriptions (订阅记录表)
记录所有订阅历史，支持自动续费。

#### 3. invoices (账单表)
记录所有账单，包括支付状态。

#### 4. users (用户表)
统一的用户表，支持多角色（超级管理员、租户管理员、医生、患者）。

#### 5. doctors (医生信息表)
医生的详细信息、职称、专长等。

#### 6. patients (患者信息表)
患者的健康档案、病史等。

#### 7. appointments (预约表)
预约记录，包括状态、排队号、诊断信息等。

#### 8. schedules (排班表)
医生的排班信息。

#### 9. payments (支付记录表)
所有支付交易记录。

---

## SaaS订阅收费模式

### 订阅套餐

| 套餐 | 价格 | 医生数 | 月预约数 | 功能 |
|------|------|--------|----------|------|
| 基础版 | ¥299/月 | 5人 | 500个 | 基础预约、患者管理、排班管理 |
| 专业版 | ¥599/月 | 15人 | 2000个 | 基础功能 + 数据统计 + 营销工具 |
| 企业版 | ¥1299/月 | 50人 | 10000个 | 所有功能 + 多门店管理 + API接口 |

### 收费流程

1. **租户注册** → 免费试用30天
2. **试用到期** → 选择套餐并支付
3. **订阅激活** → 系统自动激活服务
4. **自动续费** → 到期前3天自动生成账单
5. **欠费处理** → 逾期未支付自动停用

### 欠费停用机制

```javascript
// 定时任务每天检查过期订阅
// backend/server.js

schedule.scheduleJob('0 1 * * *', async () => {
  // 检查过期租户并自动停用
  await subscriptionService.checkExpiredSubscriptions();
});
```

当租户订阅过期且未续费时：
1. 系统自动将租户状态设置为 `expired`
2. API请求被中间件拦截，返回订阅过期提示
3. 患者无法通过小程序预约
4. 管理后台限制访问

---

## API接口示例

### 认证相关
```
POST   /api/auth/wechat-login          # 微信登录
POST   /api/auth/login                 # 账号密码登录
```

### 租户管理（超级管理员）
```
GET    /api/admin/tenants              # 获取租户列表
POST   /api/tenants/register           # 注册新租户
PUT    /api/admin/tenants/:id          # 更新租户信息
POST   /api/admin/tenants/:id/suspend  # 暂停租户
POST   /api/admin/tenants/:id/activate # 激活租户
DELETE /api/admin/tenants/:id          # 删除租户
```

### 预约管理
```
GET    /api/appointments               # 获取预约列表
POST   /api/appointments               # 创建预约
GET    /api/appointments/:id           # 获取预约详情
POST   /api/appointments/:id/cancel    # 取消预约
PUT    /api/appointments/:id/complete  # 完成预约
```

### 支付相关
```
POST   /api/payments                   # 创建支付订单
GET    /api/payments/:id/wechat-pay    # 获取微信支付参数
POST   /api/payment/wechat/notify      # 微信支付回调
POST   /api/payment/alipay/notify      # 支付宝支付回调
```

---

## 部署指南

详细的腾讯云部署步骤请参考：[腾讯云部署指南](./docs/tencent-cloud-deployment.md)

### 快速部署流程

1. **购买腾讯云服务**
   - 云服务器 CVM (2核4G起)
   - 云数据库 MySQL
   - 云数据库 Redis
   - 对象存储 COS

2. **部署后端服务**
   ```bash
   # SSH连接到服务器
   ssh root@your-server-ip

   # 安装环境
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
   nvm install 18
   npm install -g pm2

   # 部署代码
   git clone your-repo
   cd dental-clinic-saas/backend
   npm install --production
   cp .env.example .env
   vim .env  # 配置环境变量

   # 启动服务
   pm2 start server.js --name dental-api
   pm2 save
   ```

3. **配置Nginx反向代理**
4. **配置HTTPS证书**
5. **部署前端代码**
6. **配置微信小程序**

---

## 安全特性

- ✅ JWT token认证
- ✅ 密码bcrypt加密
- ✅ SQL注入防护
- ✅ XSS防护
- ✅ CORS跨域配置
- ✅ 请求频率限制
- ✅ 敏感数据脱敏
- ✅ HTTPS加密传输

---

## 监控和维护

### 日志管理
- PM2自动日志管理
- 访问日志和错误日志分离
- 日志自动轮转

### 数据备份
- 每天自动备份数据库
- 保留7天备份文件
- 支持手动备份和恢复

### 性能监控
- PM2进程监控
- 数据库慢查询监控
- Redis性能监控

---

## 开发路线图

### 已完成 ✅
- [x] 多租户架构设计
- [x] 订阅收费系统
- [x] 支付集成
- [x] 微信小程序基础功能
- [x] 管理后台核心功能
- [x] 超级管理后台

### 计划中 📋
- [ ] 短信通知功能
- [ ] 电子病历系统
- [ ] 药品库存管理
- [ ] 会员积分系统
- [ ] 营销活动管理
- [ ] 数据分析报表
- [ ] 移动端App

---

## 常见问题

### 1. 如何添加新的租户？

超级管理员在超级管理后台点击"新增租户"，填写诊所信息即可。系统会自动创建租户管理员账号。

### 2. 如何处理欠费租户？

系统会自动处理：
- 定时任务每天检查订阅状态
- 过期自动停用
- 续费后自动激活

也可以手动在超级管理后台暂停/激活租户。

### 3. 支持哪些支付方式？

目前支持：
- 微信支付（小程序支付）
- 支付宝支付

### 4. 数据是否安全？

- 多租户数据完全隔离
- 所有密码加密存储
- HTTPS加密传输
- 定期数据备份

---

## 许可证

本项目为商业项目，未经授权不得用于商业用途。

---

## 联系方式

- **技术支持**: support@example.com
- **商务合作**: business@example.com

---

## 更新日志

### v1.0.0 (2024-01-15)
- 🎉 初始版本发布
- ✨ 完整的SaaS多租户架构
- ✨ 订阅收费系统
- ✨ 微信小程序
- ✨ Web管理后台
- ✨ 支付集成

---

**⭐ 如果这个项目对你有帮助，请给个Star支持一下！**
