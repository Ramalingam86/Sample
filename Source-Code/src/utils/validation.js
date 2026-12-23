export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Accepts common formats such as +91 98765 43210, (555) 123-4567, 9876543210.
export const PHONE_REGEX = /^\+?[0-9][0-9\s().-]{7,17}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const value = String(phone || '').trim();
  if (!PHONE_REGEX.test(value)) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!String(email || '').trim()) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';

  if (!password) errors.password = 'Password is required';
  else if (password.length < 6) errors.password = 'Password must be at least 6 characters';

  return errors;
}

export function validateRegister({ name, email, phone, password, confirmPassword }) {
  const errors = {};
  if (!String(name || '').trim()) errors.name = 'Name is required';
  else if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';

  if (!String(email || '').trim()) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';

  if (!String(phone || '').trim()) errors.phone = 'Phone number is required';
  else if (!isValidPhone(phone)) errors.phone = 'Enter a valid phone number (8-15 digits)';

  if (!password) errors.password = 'Password is required';
  else if (password.length < 6) errors.password = 'Password must be at least 6 characters';

  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';

  return errors;
}

export function isFormValid(errors) {
  return Object.keys(errors).length === 0;
}

export function validateTool({ name, category, description, dailyPrice, weekendPrice, deposit }) {
  const errors = {};
  if (!String(name || '').trim()) errors.name = 'Tool name is required';
  if (!String(category || '').trim()) errors.category = 'Category is required';
  if (!String(description || '').trim()) errors.description = 'Description is required';

  const daily = Number(dailyPrice);
  const weekend = Number(weekendPrice);
  const depositValue = Number(deposit);

  if (dailyPrice === '' || dailyPrice === null || dailyPrice === undefined || Number.isNaN(daily) || daily < 0) {
    errors.dailyPrice = 'Enter a valid daily price';
  }
  if (weekendPrice !== '' && weekendPrice !== null && weekendPrice !== undefined && (Number.isNaN(weekend) || weekend < 0)) {
    errors.weekendPrice = 'Enter a valid weekend price';
  }
  if (deposit === '' || deposit === null || deposit === undefined || Number.isNaN(depositValue) || depositValue < 0) {
    errors.deposit = 'Enter a valid refundable deposit';
  }
  return errors;
}
