// app.js
App({
  globalData: {
    userInfo: null,
    token: null,
    tenantId: null, // 租户ID（从扫码或选择诊所获取）
    apiBase: 'https://your-api-domain.com/api' // 替换为你的API地址
  },

  onLaunch() {
    console.log('小程序启动');

    // 检查登录状态
    this.checkLoginStatus();

    // 获取系统信息
    this.getSystemInfo();
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    const tenantId = wx.getStorageSync('tenantId');

    if (token && userInfo) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
      this.globalData.tenantId = tenantId;
    }
  },

  // 获取系统信息
  getSystemInfo() {
    wx.getSystemInfo({
      success: (res) => {
        this.globalData.systemInfo = res;
        console.log('系统信息:', res);
      }
    });
  },

  // 微信登录
  login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            // 发送code到后端换取token
            this.getToken(res.code)
              .then(resolve)
              .catch(reject);
          } else {
            reject(new Error('获取code失败'));
          }
        },
        fail: reject
      });
    });
  },

  // 获取token
  getToken(code) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${this.globalData.apiBase}/auth/wechat-login`,
        method: 'POST',
        data: {
          code: code,
          tenantId: this.globalData.tenantId
        },
        success: (res) => {
          if (res.data.success) {
            const { token, userInfo } = res.data.data;

            // 保存到本地
            wx.setStorageSync('token', token);
            wx.setStorageSync('userInfo', userInfo);

            // 保存到全局
            this.globalData.token = token;
            this.globalData.userInfo = userInfo;

            resolve({ token, userInfo });
          } else {
            reject(new Error(res.data.message));
          }
        },
        fail: reject
      });
    });
  },

  // 获取用户信息
  getUserProfile() {
    return new Promise((resolve, reject) => {
      wx.getUserProfile({
        desc: '用于完善用户资料',
        success: (res) => {
          resolve(res.userInfo);
        },
        fail: reject
      });
    });
  },

  // 退出登录
  logout() {
    this.globalData.token = null;
    this.globalData.userInfo = null;

    wx.removeStorageSync('token');
    wx.removeStorageSync('userInfo');

    wx.reLaunch({
      url: '/pages/login/login'
    });
  },

  // 检查是否登录
  checkLogin() {
    if (!this.globalData.token) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            });
          }
        }
      });
      return false;
    }
    return true;
  },

  // 选择租户（诊所）
  selectTenant(tenantId) {
    this.globalData.tenantId = tenantId;
    wx.setStorageSync('tenantId', tenantId);
  }
});
