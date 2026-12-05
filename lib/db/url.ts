/** Neon dashboards often hand out the variable as NEONDATABASE_URL, so accept both names. */
export const databaseUrl = () => process.env.DATABASE_URL || process.env.NEONDATABASE_URL;
