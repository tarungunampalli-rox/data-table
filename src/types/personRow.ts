export type CellStatus = 'QUEUED' | 'RUNNING' | 'FINISHED' | 'FAILED'

export interface PersonRowField {
  name: string
  value: string
  state: CellStatus | null
}

/**
 * Row shape returned by the API.
 * id, createdAt, lastModifiedAt are plain.
 * Other data fields are { name, value, state }.
 */
export interface PersonRow {
  id: number
  createdAt: string // ISO datetime
  lastModifiedAt: string // ISO datetime
  firstName: PersonRowField
  lastName: PersonRowField
  email: PersonRowField
  workEmail: PersonRowField
  companyName: PersonRowField
}

export const PERSON_ROW_COLUMN_IDS = [
  'firstName',
  'lastName',
  'email',
  'workEmail',
  'companyName',
  'createdAt',
  'lastModifiedAt',
] as const

export type PersonRowColumnId = (typeof PERSON_ROW_COLUMN_IDS)[number]
