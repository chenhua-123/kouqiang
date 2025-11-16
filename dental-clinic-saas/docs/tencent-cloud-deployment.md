# 腾讯云部署指南

## 一、所需腾讯云服务

### 1. 云服务器 CVM
- **配置建议**: 2核4G（入门）/ 4核8G（推荐）
- **操作系统**: CentOS 7.6+ 或 Ubuntu 20.04+
- **用途**: 部署后端API服务

### 2. 云数据库 MySQL
- **版本**: MySQL 5.7 或 8.0
- **配置建议**: 2核4G，100GB存储
- **用途**: 存储业务数据

### 3. 云数据库 Redis
- **版本**: Redis 5.0+
- **配置建议**: 1核2G，8GB存储
- **用途**: 缓存、会话管理

### 4. 对象存储 COS
- **用途**: 存储图片、文件等静态资源

### 5. 内容分发网络 CDN
- **用途**: 加速静态资源访问

### 6. 短信服务 SMS
- **用途**: 发送验证码、通知等

### 7. 负载均衡 CLB（可选）
- **用途**: 高可用部署，负载均衡

---

## 二、部署步骤

### 步骤1: 购买和配置云服务器

1. 登录腾讯云控制台
2. 购买云服务器 CVM
3. 配置安全组，开放端口：
   - 22 (SSH)
   - 80 (HTTP)
   - 443 (HTTPS)
   - 3000 (API服务，可选)

### 步骤2: 购买云数据库

#### MySQL数据库
```bash
# 在腾讯云控制台购买云数据库MySQL
# 配置：
# - 版本: MySQL 5.7/8.0
# - 地域: 与CVM同地域
# - 规格: 2核4G起
# - 存储: 100GB起

# 创建数据库
CREATE DATABASE dental_clinic_saas DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 导入数据库结构
# 使用database/schema.sql文件
```

#### Redis数据库
```bash
# 在腾讯云控制台购买云数据库Redis
# 配置：
# - 版本: Redis 5.0+
# - 地域: 与CVM同地域
# - 规格: 1核2G
```

### 步骤3: 配置对象存储COS

1. 创建存储桶
   - 名称: dental-clinic-{region}
   - 地域: 选择离用户最近的地域
   - 访问权限: 私有读写

2. 配置CORS（如需前端直传）
```json
{
  "CORSRules": [
    {
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["GET", "POST", "PUT", "DELETE"],
      "AllowedHeaders": ["*"],
      "MaxAgeSeconds": 3600
    }
  ]
}
```

### 步骤4: 部署后端服务

#### 1. 连接到云服务器
```bash
ssh root@your-server-ip
```

#### 2. 安装环境
```bash
# 更新系统
yum update -y  # CentOS
# 或
apt update && apt upgrade -y  # Ubuntu

# 安装Node.js (推荐使用nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# 安装PM2（进程管理器）
npm install -g pm2

# 安装Git
yum install git -y  # CentOS
# 或
apt install git -y  # Ubuntu
```

#### 3. 部署代码
```bash
# 创建项目目录
mkdir -p /var/www
cd /var/www

# 克隆代码（或上传代码）
git clone your-repository-url dental-clinic-saas
cd dental-clinic-saas/backend

# 安装依赖
npm install --production

# 配置环境变量
cp .env.example .env
vim .env
# 填写数据库、Redis、微信支付等配置信息
```

#### 4. 启动服务
```bash
# 使用PM2启动
pm2 start server.js --name dental-api

# 设置开机自启
pm2 startup
pm2 save

# 查看日志
pm2 logs dental-api

# 查看状态
pm2 status
```

### 步骤5: 配置Nginx反向代理

#### 1. 安装Nginx
```bash
yum install nginx -y  # CentOS
# 或
apt install nginx -y  # Ubuntu
```

#### 2. 配置Nginx
```bash
vim /etc/nginx/conf.d/dental-api.conf
```

```nginx
# API服务配置
server {
    listen 80;
    server_name api.yourdomain.com;

    # 限制请求大小
    client_max_body_size 10M;

    # API代理
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 健康检查
    location /health {
        access_log off;
        proxy_pass http://127.0.0.1:3000/api/health;
    }
}

# 管理后台配置
server {
    listen 80;
    server_name admin.yourdomain.com;

    root /var/www/dental-clinic-saas/admin-web/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Gzip压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}

# 超级管理后台配置
server {
    listen 80;
    server_name superadmin.yourdomain.com;

    root /var/www/dental-clinic-saas/super-admin-web/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

#### 3. 启动Nginx
```bash
# 测试配置
nginx -t

# 启动Nginx
systemctl start nginx
systemctl enable nginx

# 重载配置
systemctl reload nginx
```

### 步骤6: 配置HTTPS（使用Let's Encrypt免费证书）

```bash
# 安装certbot
yum install certbot python3-certbot-nginx -y  # CentOS
# 或
apt install certbot python3-certbot-nginx -y  # Ubuntu

# 申请证书
certbot --nginx -d api.yourdomain.com
certbot --nginx -d admin.yourdomain.com
certbot --nginx -d superadmin.yourdomain.com

# 设置自动续期
crontab -e
# 添加以下行
0 3 * * * certbot renew --quiet
```

### 步骤7: 部署前端（管理后台）

```bash
# 在本地构建
cd admin-web
npm install
npm run build

# 上传到服务器
scp -r build/* root@your-server-ip:/var/www/dental-clinic-saas/admin-web/build/

# 或者在服务器上构建
cd /var/www/dental-clinic-saas/admin-web
npm install
npm run build
```

### 步骤8: 配置微信小程序

1. 在微信公众平台配置服务器域名
   - request合法域名: https://api.yourdomain.com
   - uploadFile合法域名: https://api.yourdomain.com
   - downloadFile合法域名: https://your-cos-bucket.cos.ap-region.myqcloud.com

2. 修改小程序配置
```javascript
// miniprogram/app.js
App({
  globalData: {
    apiBase: 'https://api.yourdomain.com/api'
  }
})
```

3. 使用微信开发者工具上传代码并提交审核

---

## 三、数据库初始化

```bash
# 连接到MySQL
mysql -h your-mysql-host -u root -p

# 创建数据库
CREATE DATABASE dental_clinic_saas DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 导入表结构
USE dental_clinic_saas;
SOURCE /var/www/dental-clinic-saas/database/schema.sql;

# 验证
SHOW TABLES;
```

---

## 四、环境变量配置示例

```bash
# /var/www/dental-clinic-saas/backend/.env

# 服务器配置
NODE_ENV=production
PORT=3000
API_BASE_URL=https://api.yourdomain.com

# 数据库配置
DB_HOST=your-mysql-host.tencentcdb.com
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=dental_clinic_saas
DB_CONNECTION_LIMIT=10

# Redis配置
REDIS_HOST=your-redis-host.tencentcdb.com
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
REDIS_DB=0

# JWT配置
JWT_SECRET=your_generated_secret_key_min_32_chars
JWT_EXPIRES_IN=7d

# 微信小程序配置
WECHAT_APPID=your_wechat_appid
WECHAT_SECRET=your_wechat_secret

# 微信支付配置
WECHAT_PAY_MCHID=your_merchant_id
WECHAT_PAY_API_KEY=your_api_key
WECHAT_PAY_CERT_PATH=/var/www/dental-clinic-saas/backend/cert/apiclient_cert.pem
WECHAT_PAY_KEY_PATH=/var/www/dental-clinic-saas/backend/cert/apiclient_key.pem

# 支付宝支付配置
ALIPAY_APPID=your_alipay_appid
ALIPAY_PRIVATE_KEY=your_alipay_private_key
ALIPAY_PUBLIC_KEY=alipay_public_key
ALIPAY_GATEWAY=https://openapi.alipay.com/gateway.do

# 腾讯云COS配置
COS_SECRET_ID=your_secret_id
COS_SECRET_KEY=your_secret_key
COS_BUCKET=dental-clinic-1234567890
COS_REGION=ap-guangzhou

# 超级管理员密码
SUPER_ADMIN_PASSWORD=Admin@123456
DEFAULT_TRIAL_DAYS=30
INVOICE_PREFIX=INV
```

---

## 五、监控和维护

### 1. PM2监控
```bash
# 查看进程状态
pm2 status

# 查看日志
pm2 logs dental-api

# 重启服务
pm2 restart dental-api

# 查看资源使用
pm2 monit
```

### 2. 数据库备份
```bash
# 创建备份脚本
vim /root/backup-database.sh
```

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/mysql"
mkdir -p $BACKUP_DIR

mysqldump -h your-mysql-host \
  -u root \
  -p'your_password' \
  dental_clinic_saas > $BACKUP_DIR/dental_clinic_saas_$DATE.sql

# 删除7天前的备份
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete

echo "Database backup completed: $DATE"
```

```bash
# 添加执行权限
chmod +x /root/backup-database.sh

# 添加到定时任务（每天凌晨2点）
crontab -e
0 2 * * * /root/backup-database.sh >> /var/log/db-backup.log 2>&1
```

### 3. 日志管理
```bash
# 配置PM2日志轮转
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

---

## 六、安全加固

### 1. 防火墙配置
```bash
# CentOS (firewalld)
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --reload

# Ubuntu (ufw)
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### 2. 更改SSH端口（可选）
```bash
vim /etc/ssh/sshd_config
# Port 22 改为 Port 2222

systemctl restart sshd
```

### 3. 定期更新系统
```bash
# 设置自动安全更新
yum install yum-cron -y
systemctl enable yum-cron
systemctl start yum-cron
```

---

## 七、常见问题

### 1. 数据库连接失败
- 检查安全组是否允许访问MySQL端口
- 检查数据库白名单配置
- 验证数据库账号密码

### 2. Redis连接失败
- 检查Redis服务是否运行
- 检查网络连接
- 验证密码配置

### 3. 微信支付回调失败
- 确保回调URL可以外网访问
- 检查SSL证书配置
- 验证支付密钥配置

### 4. 文件上传失败
- 检查COS配置
- 验证SecretId和SecretKey
- 检查存储桶权限

---

## 八、性能优化建议

1. **启用Redis缓存**: 缓存热点数据
2. **CDN加速**: 静态资源使用CDN
3. **数据库优化**: 添加索引、优化查询
4. **负载均衡**: 多台服务器部署
5. **数据库读写分离**: 使用主从复制

---

## 联系支持

如有问题，请联系技术支持团队。
