// server/utils/apiResponse.js

const sendSuccess = (res, data = null, message = "Success", statusCode = 200) => {
  const payload = { success: true, message };
  if (data !== null && data !== undefined) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
};

const sendCreated = (res, data = null, message = "Created successfully") =>
  sendSuccess(res, data, message, 201);

const sendPaginated = (res, items, pagination, message = "Success") =>
  res.status(200).json({
    success: true,
    message,
    data: items,
    pagination,
  });

module.exports = { sendSuccess, sendCreated, sendPaginated };
