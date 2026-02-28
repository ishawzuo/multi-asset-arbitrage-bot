# MongoDB 安装指南

## 📋 目录

1. [快速选择](#快速选择)
2. [方法1：MongoDB Atlas（云服务，推荐）](#方法1mongodb-atlas云服务推荐)
3. [方法2：本地安装（macOS）](#方法2本地安装macos)
4. [方法3：本地安装（Linux）](#方法3本地安装linux)
5. [方法4：本地安装（Windows）](#方法4本地安装windows)
6. [方法5：Docker安装](#方法5docker安装)
7. [验证安装](#验证安装)
8. [配置连接](#配置连接)

---

## 🚀 快速选择

| 方法 | 难度 | 成本 | 推荐度 | 适用场景 |
|------|------|------|--------|----------|
| **MongoDB Atlas（云）** | ⭐ | 免费/付费 | ⭐⭐⭐⭐⭐ | 快速开始，无需维护 |
| **Docker** | ⭐⭐ | 免费 | ⭐⭐⭐⭐ | 本地开发，易于管理 |
| **本地安装** | ⭐⭐⭐ | 免费 | ⭐⭐⭐ | 需要完全控制 |

**推荐**：新手使用 **MongoDB Atlas**，有经验的开发者使用 **Docker**

---

## 方法1：MongoDB Atlas（云服务，推荐）

### 优点
- ✅ 免费套餐可用（512MB存储）
- ✅ 无需本地安装
- ✅ 自动备份
- ✅ 易于管理
- ✅ 可从任何地方访问

### 步骤

#### 1. 注册账号

访问：https://www.mongodb.com/cloud/atlas/register

#### 2. 创建免费集群

1. 登录后，点击 **"Build a Database"**
2. 选择 **"M0 Free"** 套餐（免费）
3. 选择云服务商和地区（选择离你最近的）
4. 集群名称：`ArbitrageBot`（或任意名称）
5. 点击 **"Create"**

#### 3. 创建数据库用户

1. 在 **"Database Access"** 页面
2. 点击 **"Add New Database User"**
3. 选择 **"Password"** 认证方式
4. 用户名：`arbitragebot`（或自定义）
5. 密码：设置一个强密码（**记住这个密码！**）
6. 权限：选择 **"Atlas admin"** 或 **"Read and write to any database"**
7. 点击 **"Add User"**

#### 4. 配置网络访问

1. 在 **"Network Access"** 页面
2. 点击 **"Add IP Address"**
3. 选择 **"Allow Access from Anywhere"**（开发环境）
   - 或添加你的IP地址（生产环境更安全）
4. 点击 **"Confirm"**

#### 5. 获取连接字符串

1. 在 **"Database"** 页面，点击 **"Connect"**
2. 选择 **"Connect your application"**
3. 选择驱动：**"Node.js"**，版本：**"5.5 or later"**
4. 复制连接字符串，类似：
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. 替换 `<username>` 和 `<password>` 为你的数据库用户名和密码

#### 6. 配置到项目

在 `.env` 文件中：

```env
MONGODB_URI=mongodb+srv://arbitragebot:your_password@cluster0.xxxxx.mongodb.net/arbitrage_bot?retryWrites=true&w=majority
```

**注意**：
- 替换 `your_password` 为你的实际密码
- 替换 `cluster0.xxxxx` 为你的实际集群地址
- `arbitrage_bot` 是数据库名称（可以自定义）

---

## 方法2：本地安装（macOS）

### 使用 Homebrew（推荐）

```bash
# 1. 安装 Homebrew（如果还没有）
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. 安装 MongoDB
brew tap mongodb/brew
brew install mongodb-community@7.0

# 3. 启动 MongoDB 服务
brew services start mongodb-community@7.0

# 4. 验证安装
mongosh --version
```

### 手动安装

1. 下载 MongoDB Community Server：
   - 访问：https://www.mongodb.com/try/download/community
   - 选择：macOS，版本：7.0（或最新）
   - 下载 `.tgz` 文件

2. 解压并安装：
   ```bash
   tar -zxvf mongodb-macos-x86_64-7.0.x.tgz
   sudo mv mongodb-macos-x86_64-7.0.x /usr/local/mongodb
   ```

3. 创建数据目录：
   ```bash
   sudo mkdir -p /usr/local/var/mongodb
   sudo mkdir -p /usr/local/var/log/mongodb
   sudo chown $(whoami) /usr/local/var/mongodb
   sudo chown $(whoami) /usr/local/var/log/mongodb
   ```

4. 启动 MongoDB：
   ```bash
   /usr/local/mongodb/bin/mongod --dbpath /usr/local/var/mongodb --logpath /usr/local/var/log/mongodb/mongo.log --fork
   ```

### 配置到项目

在 `.env` 文件中：

```env
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot
```

---

## 方法3：本地安装（Linux）

### Ubuntu/Debian

```bash
# 1. 导入 MongoDB 公钥
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor

# 2. 添加 MongoDB 仓库
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# 3. 更新包列表
sudo apt-get update

# 4. 安装 MongoDB
sudo apt-get install -y mongodb-org

# 5. 启动 MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod  # 设置开机自启

# 6. 验证安装
mongosh --version
```

### CentOS/RHEL

```bash
# 1. 创建 MongoDB 仓库文件
sudo vi /etc/yum.repos.d/mongodb-org-7.0.repo

# 添加以下内容：
[mongodb-org-7.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/$releasever/mongodb-org/7.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://pgp.mongodb.com/server-7.0.asc

# 2. 安装 MongoDB
sudo yum install -y mongodb-org

# 3. 启动 MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# 4. 验证安装
mongosh --version
```

### 配置到项目

在 `.env` 文件中：

```env
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot
```

---

## 方法4：本地安装（Windows）

### 步骤

1. **下载 MongoDB**
   - 访问：https://www.mongodb.com/try/download/community
   - 选择：Windows，版本：7.0
   - 下载 `.msi` 安装包

2. **运行安装程序**
   - 双击 `.msi` 文件
   - 选择 **"Complete"** 安装
   - 勾选 **"Install MongoDB as a Service"**
   - 勾选 **"Install MongoDB Compass"**（图形界面工具，可选）

3. **安装完成**
   - MongoDB 会自动作为 Windows 服务启动
   - 可以在 **"服务"** 中管理 MongoDB

4. **验证安装**
   ```cmd
   mongosh --version
   ```

### 配置到项目

在 `.env` 文件中：

```env
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot
```

---

## 方法5：Docker安装（推荐用于开发）

### 优点
- ✅ 易于安装和管理
- ✅ 隔离环境
- ✅ 易于清理和重置
- ✅ 跨平台一致

### 安装步骤

#### 1. 安装 Docker

- macOS/Windows: 下载 Docker Desktop
  - https://www.docker.com/products/docker-desktop
- Linux: 
  ```bash
  curl -fsSL https://get.docker.com -o get-docker.sh
  sudo sh get-docker.sh
  ```

#### 2. 运行 MongoDB 容器

```bash
# 运行 MongoDB（带持久化存储）
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -v mongodb_data:/data/db \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=your_password \
  mongo:7.0

# 或者使用 docker-compose（推荐）
```

#### 3. 使用 docker-compose（推荐）

创建 `docker-compose.yml` 文件：

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7.0
    container_name: arbitrage_mongodb
    restart: always
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: your_password
    volumes:
      - mongodb_data:/data/db
    networks:
      - arbitrage_network

volumes:
  mongodb_data:

networks:
  arbitrage_network:
```

运行：

```bash
# 启动
docker-compose up -d

# 停止
docker-compose down

# 查看日志
docker-compose logs -f mongodb
```

#### 4. 配置到项目

在 `.env` 文件中：

```env
# 如果设置了用户名密码
MONGODB_URI=mongodb://admin:your_password@localhost:27017/arbitrage_bot?authSource=admin

# 如果没有设置用户名密码
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot
```

---

## ✅ 验证安装

### 方法1：使用 mongosh（命令行）

```bash
# 连接到 MongoDB
mongosh

# 或者指定连接字符串
mongosh "mongodb://localhost:27017"

# 在 MongoDB shell 中：
> show dbs
> use arbitrage_bot
> db.test.insertOne({test: "hello"})
> db.test.find()
```

### 方法2：使用代码测试

创建测试文件 `test-mongodb.js`：

```javascript
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/arbitrage_bot';

mongoose.connect(uri)
  .then(() => {
    console.log('✅ MongoDB 连接成功！');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ MongoDB 连接失败：', error.message);
    process.exit(1);
  });
```

运行：

```bash
node test-mongodb.js
```

### 方法3：使用 MongoDB Compass（图形界面）

1. 下载：https://www.mongodb.com/products/compass
2. 安装并打开
3. 输入连接字符串：
   - 本地：`mongodb://localhost:27017`
   - Atlas：你的 Atlas 连接字符串
4. 点击 **"Connect"**

---

## 🔧 配置连接

### 在项目中使用

#### 1. 更新 `.env` 文件

```env
# MongoDB Atlas（云服务）
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/arbitrage_bot?retryWrites=true&w=majority

# 本地 MongoDB（无认证）
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot

# 本地 MongoDB（有认证）
MONGODB_URI=mongodb://admin:password@localhost:27017/arbitrage_bot?authSource=admin
```

#### 2. 测试连接

运行机器人：

```bash
npm run dev
```

如果看到：
```
✅ Connected to MongoDB
```

说明连接成功！

---

## 🛠️ 常见问题

### 1. 连接被拒绝

**问题**：`MongoServerError: connect ECONNREFUSED`

**解决**：
- 检查 MongoDB 是否运行：`brew services list`（macOS）或 `systemctl status mongod`（Linux）
- 检查端口是否正确：默认是 27017
- 检查防火墙设置

### 2. 认证失败

**问题**：`MongoServerError: Authentication failed`

**解决**：
- 检查用户名和密码是否正确
- 检查 `authSource` 参数（如果使用 root 用户）
- Atlas：确保 IP 地址已添加到白名单

### 3. 网络超时（Atlas）

**问题**：连接 Atlas 超时

**解决**：
- 检查网络连接
- 确保 IP 地址已添加到 Atlas 白名单
- 尝试使用 `mongodb://` 而不是 `mongodb+srv://`（如果 DNS 有问题）

### 4. Docker 容器无法访问

**问题**：从主机无法连接到 Docker 中的 MongoDB

**解决**：
- 确保端口映射正确：`-p 27017:27017`
- 检查防火墙设置
- 使用 `localhost` 而不是 `127.0.0.1`（某些系统）

---

## 📊 性能建议

### 开发环境
- 使用 MongoDB Atlas 免费套餐
- 或本地 Docker 安装

### 生产环境
- 使用 MongoDB Atlas 付费套餐（更好的性能）
- 或自建 MongoDB 集群（需要运维能力）

### 数据备份
- Atlas：自动备份（付费套餐）
- 本地：定期备份数据目录
- Docker：备份 volume

---

## 🎯 推荐方案

**对于新手**：
1. 使用 **MongoDB Atlas 免费套餐**
2. 5分钟即可完成设置
3. 无需本地安装和维护

**对于开发者**：
1. 使用 **Docker Compose**
2. 易于管理和重置
3. 与生产环境一致

**对于生产环境**：
1. 使用 **MongoDB Atlas 付费套餐**
2. 或自建 MongoDB 集群
3. 配置自动备份

---

**完成！** 现在你可以在 `.env` 文件中配置 `MONGODB_URI` 并开始使用机器人了。

