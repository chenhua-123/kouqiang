// pages/appointment/appointment.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    currentStep: 1,
    doctors: [],
    selectedDoctor: null,
    availableDates: [],
    selectedDate: '',
    timeSlots: [],
    selectedTimeSlot: null,
    patientName: '',
    patientPhone: '',
    symptoms: '',
    submitting: false
  },

  onLoad(options) {
    // 如果传入了医生ID，直接跳到第二步
    if (options.doctorId) {
      this.loadDoctorById(options.doctorId);
      this.setData({ currentStep: 2 });
    } else {
      this.loadDoctors();
    }

    this.loadPatientInfo();
    this.generateAvailableDates();
  },

  // 加载医生列表
  loadDoctors() {
    wx.showLoading({ title: '加载中...' });

    api.getDoctors({ page: 1, pageSize: 20 })
      .then(res => {
        this.setData({
          doctors: res.data.list
        });
      })
      .catch(err => {
        console.error('加载医生列表失败:', err);
      })
      .finally(() => {
        wx.hideLoading();
      });
  },

  // 加载指定医生
  loadDoctorById(doctorId) {
    api.getDoctorById(doctorId)
      .then(res => {
        this.setData({
          selectedDoctor: res.data,
          doctors: [res.data]
        });
        this.loadTimeSlots();
      })
      .catch(err => {
        console.error('加载医生信息失败:', err);
      });
  },

  // 加载患者信息
  loadPatientInfo() {
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      this.setData({
        patientName: userInfo.real_name || '',
        patientPhone: userInfo.phone || ''
      });
    }
  },

  // 生成可选日期（未来7天）
  generateAvailableDates() {
    const dates = [];
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);

      const dateStr = this.formatDate(date);
      const weekday = i === 0 ? '今天' : `周${weekdays[date.getDay()]}`;
      const day = `${date.getMonth() + 1}/${date.getDate()}`;

      dates.push({
        date: dateStr,
        weekday,
        day
      });
    }

    this.setData({
      availableDates: dates,
      selectedDate: dates[0].date
    });
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // 选择医生
  selectDoctor(e) {
    const doctor = e.currentTarget.dataset.doctor;
    this.setData({ selectedDoctor: doctor });
  },

  // 选择日期
  selectDate(e) {
    const date = e.currentTarget.dataset.date;
    this.setData({ selectedDate: date });
    this.loadTimeSlots();
  },

  // 加载时间段
  loadTimeSlots() {
    if (!this.data.selectedDoctor || !this.data.selectedDate) {
      return;
    }

    wx.showLoading({ title: '加载中...' });

    api.getDoctorSchedules(this.data.selectedDoctor.id, this.data.selectedDate)
      .then(res => {
        this.setData({
          timeSlots: res.data || []
        });
      })
      .catch(err => {
        console.error('加载时间段失败:', err);
        wx.showToast({
          title: '该日期暂无排班',
          icon: 'none'
        });
      })
      .finally(() => {
        wx.hideLoading();
      });
  },

  // 选择时间段
  selectTimeSlot(e) {
    const slot = e.currentTarget.dataset.slot;

    if (slot.status !== 'available') {
      wx.showToast({
        title: '该时段不可预约',
        icon: 'none'
      });
      return;
    }

    this.setData({ selectedTimeSlot: slot });
  },

  // 下一步
  nextStep() {
    const { currentStep, selectedDoctor, selectedDate, selectedTimeSlot } = this.data;

    if (currentStep === 1 && !selectedDoctor) {
      wx.showToast({
        title: '请选择医生',
        icon: 'none'
      });
      return;
    }

    if (currentStep === 2 && !selectedTimeSlot) {
      wx.showToast({
        title: '请选择时间段',
        icon: 'none'
      });
      return;
    }

    this.setData({
      currentStep: currentStep + 1
    });

    // 进入第二步时加载时间段
    if (currentStep === 1) {
      this.loadTimeSlots();
    }
  },

  // 上一步
  prevStep() {
    this.setData({
      currentStep: this.data.currentStep - 1
    });
  },

  // 输入姓名
  onInputName(e) {
    this.setData({ patientName: e.detail.value });
  },

  // 输入手机号
  onInputPhone(e) {
    this.setData({ patientPhone: e.detail.value });
  },

  // 输入症状
  onInputSymptoms(e) {
    this.setData({ symptoms: e.detail.value });
  },

  // 提交预约
  submitAppointment() {
    const { selectedDoctor, selectedDate, selectedTimeSlot, patientName, patientPhone, symptoms } = this.data;

    // 验证
    if (!patientName) {
      wx.showToast({
        title: '请输入姓名',
        icon: 'none'
      });
      return;
    }

    if (!patientPhone || !/^1[3-9]\d{9}$/.test(patientPhone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }

    this.setData({ submitting: true });

    // 提交预约
    api.createAppointment({
      doctorId: selectedDoctor.id,
      scheduleId: selectedTimeSlot.id,
      appointmentDate: selectedDate,
      appointmentTime: selectedTimeSlot.time_slot_start,
      symptoms: symptoms
    })
      .then(res => {
        wx.showToast({
          title: '预约成功',
          icon: 'success',
          duration: 2000
        });

        // 跳转到预约成功页面
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/appointment-success/appointment-success?appointmentId=${res.data.appointmentId}&queueNumber=${res.data.queueNumber}`
          });
        }, 2000);
      })
      .catch(err => {
        console.error('预约失败:', err);
        wx.showToast({
          title: err.message || '预约失败',
          icon: 'none'
        });
      })
      .finally(() => {
        this.setData({ submitting: false });
      });
  }
});
