export const routes={admin:'/admin',restaurant_owner:'/owner',staff:'/staff',diner:'/diner'}
export type Role=keyof typeof routes
export function route(role:Role){return routes[role]}
export const names=['Strawberry Milk','Brown Butter Maple','Yuzu Meringue','Bramble','Black Sesame']
export const boxPrice=24
export function day(date:Date){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)}
