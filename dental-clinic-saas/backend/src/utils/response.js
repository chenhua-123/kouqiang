// 统一响应格式工具

const success = (res, data = null, message = '操作成功', statusCode = 200) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data
    });
};

const error = (res, message = '操作失败', statusCode = 400, errorCode = null) => {
    return res.status(statusCode).json({
        success: false,
        message,
        errorCode
    });
};

const paginate = (res, data, total, page, pageSize, message = '查询成功') => {
    return res.status(200).json({
        success: true,
        message,
        data: {
            list: data,
            pagination: {
                total,
                page: parseInt(page),
                pageSize: parseInt(pageSize),
                totalPages: Math.ceil(total / pageSize)
            }
        }
    });
};

module.exports = {
    success,
    error,
    paginate
};
