// 遠端搜尋範例用的假 API：400 位使用者，延遲 400ms 回傳符合的前 20 筆
const FIRST = ['Alice', 'Bob', 'Carol', 'Dave', 'Erin', 'Frank', 'Grace', 'Heidi', 'Ivan', 'Judy', 'Kevin', 'Laura', 'Mike', 'Nina', 'Oscar', 'Peggy', 'Quinn', 'Rita', 'Sam', 'Tina']
const LAST = ['Chen', 'Lin', 'Wang', 'Huang', 'Smith', 'Garcia', 'Kim', 'Sato', 'Rossi', 'Novak', 'Brown', 'Lee', 'Silva', 'Khan', 'Weber', 'Dubois', 'Ito', 'Park', 'Lopez', 'Wright']

const USERS = FIRST.flatMap((first) =>
  LAST.map((last) => ({
    login: `${first}.${last}`.toLowerCase(),
    name: `${first} ${last}`,
    initials: first[0] + last[0],
  }))
)

export const SEARCH_DELAY = 400

export async function searchUsers(text) {
  await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY))
  const query = text.trim().toLowerCase()
  return USERS.filter((user) => user.name.toLowerCase().includes(query) || user.login.includes(query)).slice(0, 20)
}
