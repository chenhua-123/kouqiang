// API请求工具
const app = getApp();

// 请求基础配置
const request = (url, options = {}) => {
  return new Promise((resolve, reject) => {
    const {
      method = 'GET',
      data = {},
      header = {},
      showLoading = true
    } = options;

    // 显示加载提示
    if (showLoading) {
      wx.showLoading({
        title: '加载中...',
        mask: true
      });
    }

    // 构建请求头
    const requestHeader = {
      'Content-Type': 'application/json',
      ...header
    };

    // 添加token
    if (app.globalData.token) {
      requestHeader['Authorization'] = `Bearer ${app.globalData.token}`;
    }

    // 添加租户ID
    if (app.globalData.tenantId) {
      requestHeader['X-Tenant-Id'] = app.globalData.tenantId;
    }

    wx.request({
      url: `${app.globalData.apiBase}${url}`,
      method,
      data,
      header: requestHeader,
      success: (res) => {
        if (showLoading) {
          wx.hideLoading();
        }

        // 处理响应
        if (res.statusCode === 200) {
          if (res.data.success) {
            resolve(res.data);
          } else {
            // 业务错误
            wx.showToast({
              title: res.data.message || '请求失败',
              icon: 'none',
              duration: 2000
            });

            // 订阅过期处理
            if (res.data.errorCode === 'SUBSCRIPTION_EXPIRED') {
              wx.showModal({
                title: '提示',
                content: '该诊所订阅已过期，暂时无法使用',
                showCancel: false
              });
            }

            reject(res.data);
          }
        } else if (res.statusCode === 401) {
          // 未授权，清除登录信息
          app.logout();
          reject(new Error('登录已过期'));
        } else {
          wx.showToast({
            title: '网络错误',
            icon: 'none',
            duration: 2000
          });
          reject(new Error(`请求失败: ${res.statusCode}`));
        }
      },
      fail: (err) => {
        if (showLoading) {
          wx.hideLoading();
        }

        wx.showToast({
          title: '网络连接失败',
          icon: 'none',
          duration: 2000
        });

        reject(err);
      }
    });
  });
};

// API接口
const api = {
  // ========== 认证相关 ==========
  // 微信登录
  wechatLogin: (data) => request('/auth/wechat-login', {
    method: 'POST',
    data,
    showLoading: false
  }),

  // ========== 医生相关 ==========
  // 获取医生列表
  getDoctors: (params) => request('/doctors', {
    method: 'GET',
    data: params
  }),

  // 获取医生详情
  getDoctorById: (id) => request(`/doctors/${id}`),

  // 获取医生排班
  getDoctorSchedules: (doctorId, date) => request(`/doctors/${doctorId}/schedules`, {
    method: 'GET',
    data: { date }
  }),

  // ========== 预约相关 ==========
  // 创建预约
  createAppointment: (data) => request('/appointments', {
    method: 'POST',
    data
  }),

  // 获取我的预约列表
  getMyAppointments: (params) => request('/appointments/my', {
    method: 'GET',
    data: params
  }),

  // 获取预约详情
  getAppointmentById: (id) => request(`/appointments/${id}`),

  // 取消预约
  cancelAppointment: (id, reason) => request(`/appointments/${id}/cancel`, {
    method: 'POST',
    data: { reason }
  }),

  // ========== 服务项目相关 ==========
  // 获取服务项目列表
  getServices: (params) => request('/services', {
    method: 'GET',
    data: params
  }),

  // ========== 支付相关 ==========
  // 创建支付订单
  createPayment: (data) => request('/payments', {
    method: 'POST',
    data
  }),

  // 获取支付参数（微信支付）
  getWechatPayParams: (paymentId) => request(`/payments/${paymentId}/wechat-pay`),

  // 查询支付状态
  getPaymentStatus: (paymentId) => request(`/payments/${paymentId}/status`),

  // ========== 用户相关 ==========
  // 获取用户信息
  getUserInfo: () => request('/users/me'),

  // 更新用户信息
  updateUserInfo: (data) => request('/users/me', {
    method: 'PUT',
    data
  }),

  // 获取患者信息
  getPatientInfo: () => request('/patients/me'),

  // 更新患者信息
  updatePatientInfo: (data) => request('/patients/me', {
    method: 'PUT',
    data
  })
};

module.exports = api;
