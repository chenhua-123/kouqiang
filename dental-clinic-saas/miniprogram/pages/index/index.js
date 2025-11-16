// pages/index/index.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    banners: [
      { image: '/images/banner1.jpg' },
      { image: '/images/banner2.jpg' },
      { image: '/images/banner3.jpg' }
    ],
    clinicInfo: {
      name: '加载中...',
      phone: '',
      address: '',
      businessHours: '周一至周日 8:00-20:00'
    },
    doctors: [],
    notices: []
  },

  onLoad() {
    this.loadClinicInfo();
    this.loadRecommendedDoctors();
    this.loadNotices();
  },

  onShow() {
    // 每次显示页面时刷新数据
    if (app.globalData.tenantId) {
      this.loadClinicInfo();
    }
  },

  // 加载医院信息
  loadClinicInfo() {
    const tenantId = app.globalData.tenantId;
    if (!tenantId) {
      // 如果没有租户ID，显示选择诊所页面
      wx.showModal({
        title: '提示',
        content: '请先选择或扫码进入诊所',
        showCancel: false
      });
      return;
    }

    // 从本地存储或后端加载诊所信息
    const clinicInfo = wx.getStorageSync('clinicInfo');
    if (clinicInfo) {
      this.setData({ clinicInfo });
    }

    // 这里可以调用API获取最新的诊所信息
    // api.getClinicInfo(tenantId).then(res => { ... });
  },

  // 加载推荐医生
  loadRecommendedDoctors() {
    api.getDoctors({ page: 1, pageSize: 5 })
      .then(res => {
        this.setData({
          doctors: res.data.list
        });
      })
      .catch(err => {
        console.error('加载医生列表失败:', err);
      });
  },

  // 加载通知公告
  loadNotices() {
    // 模拟数据，实际应从API获取
    this.setData({
      notices: [
        { id: 1, content: '本周六上午有义诊活动，欢迎前来咨询' },
        { id: 2, content: '新增儿童口腔护理项目，优惠进行中' },
        { id: 3, content: '春节期间营业时间调整通知' }
      ]
    });
  },

  // 跳转到医生列表
  goToDoctors() {
    wx.navigateTo({
      url: '/pages/doctors/doctors'
    });
  },

  // 跳转到预约页面
  goToAppointment() {
    if (!app.checkLogin()) {
      return;
    }

    wx.navigateTo({
      url: '/pages/appointment/appointment'
    });
  },

  // 跳转到排队查询
  goToQueue() {
    if (!app.checkLogin()) {
      return;
    }

    wx.navigateTo({
      url: '/pages/my-appointments/my-appointments?tab=today'
    });
  },

  // 跳转到诊疗项目
  goToServices() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 跳转到医生详情
  goToDoctorDetail(e) {
    const doctorId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/doctor-detail/doctor-detail?id=${doctorId}`
    });
  },

  // 拨打电话
  callPhone() {
    const phone = this.data.clinicInfo.phone;
    if (!phone) {
      wx.showToast({
        title: '电话号码未设置',
        icon: 'none'
      });
      return;
    }

    wx.makePhoneCall({
      phoneNumber: phone
    });
  },

  // 查看位置
  viewLocation() {
    const address = this.data.clinicInfo.address;
    if (!address) {
      wx.showToast({
        title: '地址未设置',
        icon: 'none'
      });
      return;
    }

    // 这里可以使用地图API打开位置
    wx.showToast({
      title: '地图功能开发中',
      icon: 'none'
    });
  }
});
