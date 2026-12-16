// @sdd API-001
export async function listUsers(db, { name, status, page = 1 }) {
  // @sdd DB-001
  return db.users.find({ name, status, page });
}
