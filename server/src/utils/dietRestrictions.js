import { isEmailConfigured } from '../services/emailService.js';
import { kitchenOf } from '../services/kitchen.js';

export const VALID_DIETS = [
  'vegetarian',
  'vegan',
  'gluten-free',
  'dairy-free',
  'keto',
  'low-carb',
  'paleo',
  'nut-free',
];

export function sanitizeDiets(input) {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((d) => VALID_DIETS.includes(d)))];
}

export function publicUser(user) {
  const kitchen = kitchenOf(user);
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    householdSize: kitchen.household_size,
    dietRestrictions: JSON.parse(kitchen.diet_restrictions),
    calorieGoal: user.calorie_goal,
    authProvider: user.google_id ? 'google' : 'password',
    emailVerified: Boolean(user.email_verified),
    needsEmailVerification: !user.email_verified && isEmailConfigured(),
  };
}
