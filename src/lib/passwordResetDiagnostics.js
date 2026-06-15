export const validateAccessToken = (token) => {
  if (!token) return { isValid: false, message: 'Token is missing' };
  if (typeof token !== 'string' || token.trim() === '') return { isValid: false, message: 'Token is empty' };
  
  const parts = token.split('.');
  if (parts.length !== 3) return { isValid: false, message: 'Invalid JWT format (does not have 3 parts)' };
  
  return { isValid: true, message: 'Token format is valid' };
};

export const logTokenStatus = (token, logger) => {
  const { isValid, message } = validateAccessToken(token);
  logger(`Token check: ${isValid ? 'Valid' : 'Invalid'} - ${message}`, isValid ? 'info' : 'warning');
  
  if (token) {
    logger(`Token start: ${token.substring(0, 20)}...`, 'info');
  } else {
    logger('Token does not exist', 'error');
  }
};

export const logUserObject = (user, logger) => {
  if (!user) {
    logger('User object is null or undefined', 'warning');
    return;
  }
  logger(`User ID: ${user.id || 'N/A'}, Email: ${user.email || 'N/A'}`, 'info');
};

export const logPasswordLength = (password, logger) => {
  logger(`New password length: ${password ? password.length : 0} characters`, 'info');
};

export const logErrorDetails = (error, logger) => {
  if (!error) {
    logger('Error object is null', 'error');
    return;
  }
  
  logger(`Full error object type: ${typeof error}`, 'error');
  logger(`Error message: ${error.message || 'N/A'}`, 'error');
  logger(`Error status: ${error.status || 'N/A'}`, 'error');
  logger(`Error code: ${error.code || 'N/A'}`, 'error');
  
  if (error.details) {
    logger(`Error details: ${typeof error.details === 'string' ? error.details : JSON.stringify(error.details)}`, 'error');
  }
};