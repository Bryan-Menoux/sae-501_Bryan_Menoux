import { Type, type Static } from 'typebox';
import {
  amountSchema,
  nullableAmountSchema,
  nullableStringSchema,
  nullableTextSchema,
  requiredTextSchema,
  uuidSchema,
} from '../shared/trip-schemas.js';
import { memberColorSchema } from '../trip/trip.schemas.js';

const titleMaxLength = 150;
const categoryIdMaxLength = 100;
const currencyCodePattern = '^[A-Z]{3}$';

const nullableUuidSchema = Type.Union([uuidSchema, Type.Null()]);

export const budgetCategorySchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  parentId: nullableStringSchema,
});

export const categoryListSchema = Type.Object({
  categories: Type.Array(budgetCategorySchema),
});

const budgetItemFields = {
  id: Type.String(),
  categoryId: Type.String(),
  categoryName: Type.String(),
  title: Type.String(),
  plannedEur: amountSchema,
  actualEur: nullableAmountSchema,
  localCurrency: nullableStringSchema,
  stopId: nullableStringSchema,
  activityId: nullableStringSchema,
  legId: nullableStringSchema,
  accommodationId: nullableStringSchema,
  personalEquipmentId: nullableStringSchema,
};

export const personalBudgetSchema = Type.Object({
  budget: Type.Object({
    id: Type.String(),
    showLocalCurrency: Type.Boolean(),
    totalPlannedEur: Type.Number(),
    totalActualEur: Type.Number(),
    totalRemainingEur: Type.Number(),
  }),
  items: Type.Array(Type.Object(budgetItemFields)),
  shares: Type.Array(
    Type.Object({
      itemId: Type.String(),
      title: Type.String(),
      categoryId: Type.String(),
      stopId: nullableStringSchema,
      plannedEur: Type.Number(),
      paidEur: nullableAmountSchema,
      participantCount: Type.Integer(),
    }),
  ),
  equipment: Type.Array(
    Type.Object({
      suggestionId: nullableStringSchema,
      name: Type.String(),
      status: nullableStringSchema,
      plannedEur: Type.Number(),
      actualEur: nullableAmountSchema,
      isForGroup: Type.Boolean(),
      removed: Type.Boolean(),
    }),
  ),
});

export const personalItemResponseSchema = Type.Object({
  item: Type.Object(budgetItemFields),
});

export const personalSettingsBodySchema = Type.Object({
  showLocalCurrency: Type.Boolean(),
});

export const personalItemBodySchema = Type.Object({
  categoryId: Type.String({ minLength: 1, maxLength: categoryIdMaxLength }),
  title: requiredTextSchema(titleMaxLength),
  plannedEur: amountSchema,
  actualEur: Type.Optional(nullableAmountSchema),
  localCurrency: Type.Optional(Type.Union([Type.String({ pattern: currencyCodePattern }), Type.Null()])),
  stopId: Type.Optional(nullableUuidSchema),
  activityId: Type.Optional(nullableUuidSchema),
  legId: Type.Optional(nullableUuidSchema),
  accommodationId: Type.Optional(nullableUuidSchema),
  personalEquipmentId: Type.Optional(nullableUuidSchema),
});

const sharedItemFields = {
  id: Type.String(),
  categoryId: Type.String(),
  categoryName: Type.String(),
  title: Type.String(),
  enteredEur: amountSchema,
  isPerPerson: Type.Boolean(),
  estimatedEur: Type.Number(),
  paidEur: Type.Number(),
  remainingEur: Type.Number(),
  paidCount: Type.Integer(),
  isForEveryone: Type.Boolean(),
  participantIds: Type.Array(Type.String()),
  shares: Type.Array(
    Type.Object({
      displayName: Type.String(),
      color: memberColorSchema,
      amountEur: Type.Number(),
      isPaid: Type.Boolean(),
    }),
  ),
  notes: nullableStringSchema,
  stopId: nullableStringSchema,
  activityId: nullableStringSchema,
  legId: nullableStringSchema,
  accommodationId: nullableStringSchema,
};

export const sharedBudgetSchema = Type.Object({
  budget: Type.Object({
    id: Type.String(),
    totalEstimatedEur: Type.Number(),
    totalPaidEur: Type.Number(),
    totalRemainingEur: Type.Number(),
  }),
  items: Type.Array(Type.Object(sharedItemFields)),
  equipment: Type.Array(
    Type.Object({
      suggestionId: Type.String(),
      name: Type.String(),
      priceEur: Type.Number(),
      isForGroup: Type.Boolean(),
      neededCount: Type.Integer(),
      totalEur: Type.Number(),
      paidEur: Type.Number(),
      remainingEur: Type.Number(),
      paidCount: Type.Integer(),
    }),
  ),
});

export const sharedItemResponseSchema = Type.Object({
  item: Type.Object(sharedItemFields),
});

export const sharedItemBodySchema = Type.Object({
  categoryId: Type.String({ minLength: 1, maxLength: categoryIdMaxLength }),
  title: requiredTextSchema(titleMaxLength),
  estimatedEur: amountSchema,
  isPerPerson: Type.Optional(Type.Boolean()),
  isForEveryone: Type.Optional(Type.Boolean()),
  participantIds: Type.Optional(Type.Array(uuidSchema, { uniqueItems: true })),
  notes: Type.Optional(nullableTextSchema(2000)),
  stopId: Type.Optional(nullableUuidSchema),
  activityId: Type.Optional(nullableUuidSchema),
  legId: Type.Optional(nullableUuidSchema),
  accommodationId: Type.Optional(nullableUuidSchema),
});

export const paymentBodySchema = Type.Object({
  paidEur: amountSchema,
});

export const budgetItemParamsSchema = Type.Object({
  tripId: uuidSchema,
  itemId: uuidSchema,
});

export type PersonalItemBody = Static<typeof personalItemBodySchema>;
export type SharedItemBody = Static<typeof sharedItemBodySchema>;
