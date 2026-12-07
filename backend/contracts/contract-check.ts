import type { components, paths } from './fixture.generated.js';
const trashDeleteStatus: components['schemas']['TrashDeleteStatus'] = { state: 'delete_unknown', operationId: null };
// @ts-expect-error only documented delete states are allowed
const invalidTrashDeleteStatus: components['schemas']['TrashDeleteStatus'] = { state: 'completed', operationId: null };
void [trashDeleteStatus, invalidTrashDeleteStatus];
const valid: components['schemas']['ContractFixture'] = { note: null, state: 'Ready' };
// @ts-expect-error unknown enum values are forbidden
const invalid: components['schemas']['ContractFixture'] = { note: null, state: 'Other' };
// @ts-expect-error note must be present
const missing: components['schemas']['ContractFixture'] = { state: 'Ready' };
const header: paths['/api/v1/_contract-fixtures/binary']['get']['parameters']['header'] = { 'If-Range': '"etag"', Range: 'bytes=0-1' };
type ErrorResponses = paths['/api/v1/_contract-fixtures/error']['get']['responses'];
const problem: ErrorResponses[500]['content']['application/problem+json'] = { code: 'internal_error', traceId: 'trace' };
// @ts-expect-error both problem identifiers are mandatory strings
const missingProblem: ErrorResponses[500]['content']['application/problem+json'] = {};
const invitation: paths['/api/v1/admin/invitations']['post']['requestBody']['content']['application/json'] = {};
// @ts-expect-error the error fixture never returns HTTP 200
type UnexpectedSuccess = ErrorResponses[200];
type RecoveryLimited = paths['/api/v1/admin/workspaces/{id}/recovery']['post']['responses'][429];
const recoveryLimit: RecoveryLimited['headers'] = { 'Cache-Control': 'no-store', 'Retry-After': 60 };
// @ts-expect-error a rate-limited response must declare Retry-After
const missingRetry: RecoveryLimited['headers'] = { 'Cache-Control': 'no-store' };
type SessionFailure = paths['/api/v1/session']['get']['responses'][500];
const sessionFailure: SessionFailure['content']['application/problem+json'] = problem;
// @ts-expect-error internal errors on session routes require Cache-Control
const missingCacheControl: SessionFailure['headers'] = {};
void [valid, invalid, missing, header, problem, missingProblem, invitation, recoveryLimit, missingRetry, sessionFailure, missingCacheControl];

// D6 PATCH permits omission but rejects explicit null except for parentId and documentDate.
type TopicPatch = paths['/api/v1/topics/{id}']['patch']['requestBody']['content']['application/json'];
type DocumentPatch = paths['/api/v1/documents/{id}']['patch']['requestBody']['content']['application/json'];
type TagPatch = paths['/api/v1/tags/{id}']['patch']['requestBody']['content']['application/json'];
type TagCreate = paths['/api/v1/tags']['post']['requestBody']['content']['application/json'];
const topicPatch: TopicPatch = { parentId: null };
const documentPatch: DocumentPatch = { documentDate: null, kind: 'note' };
const tagPatch: TagPatch = { description: '' };
const tagCreate: TagCreate = { name: 'Test', description: '', color: '#123456' };
const emptyPatch: DocumentPatch = {};
// @ts-expect-error null is not a valid name
const nullTopic: TopicPatch = { name: null };
// @ts-expect-error null is not a valid document title
const nullTitle: DocumentPatch = { title: null };
// @ts-expect-error null is not a valid document topic
const nullTopicId: DocumentPatch = { topicId: null };
// @ts-expect-error invalid document kind
const badKind: DocumentPatch = { kind: 'unknown' };
// @ts-expect-error null is not a valid tag description
const nullDescription: TagPatch = { description: null };
// @ts-expect-error tag creation requires all editable fields
const incompleteTag: TagCreate = { name: 'Test' };
// @ts-expect-error a numeric page count is never serialized as a string
const invalidPageCount: components['schemas']['DocumentDto']['pageCount'] = '10';
// @ts-expect-error availability is a closed value set
const invalidAvailability: components['schemas']['DocumentDto']['availability'] = 'unknown';
void [topicPatch, documentPatch, tagPatch, tagCreate, emptyPatch, nullTopic, nullTitle, nullTopicId,
  badKind, nullDescription, incompleteTag, invalidPageCount, invalidAvailability];

// D5 operations expose either a live operation or a completed delete receipt.
type FileStatus = paths['/api/v1/operations/{id}']['get']['responses'][200]['content']['application/json'];
const live: FileStatus = { id: 'id', kind: 'upload', state: 'prepared', updatedAt: '2026-11-29T00:00:00Z' };
const receipt: FileStatus = { id: 'id', kind: 'delete', state: 'completed', completedAt: '2026-11-29T00:00:00Z' };
// @ts-expect-error unknown state is not in the closed operation contract
const invalidState: FileStatus = { id: 'id', kind: 'upload', state: 'other', updatedAt: '2026-11-29T00:00:00Z' };
// @ts-expect-error an operation or receipt requires its respective timestamp
const missingTimestamp: FileStatus = { id: 'id', kind: 'delete', state: 'completed' };
// @ts-expect-error a delete receipt cannot have upload kind
const invalidReceipt: FileStatus = { id: 'id', kind: 'upload', state: 'completed', completedAt: '2026-11-29T00:00:00Z' };
const trashQuery: paths['/api/v1/trash']['get']['parameters']['query'] = { cursor: 'opaque', limit: 50 };
void [live, receipt, invalidState, missingTimestamp, invalidReceipt, trashQuery];

// D5 purge correlation must be known before DELETE and is recoverable without the initial response.
type PurgeHeaders = paths['/api/v1/trash/{id}']['delete']['parameters']['header'];
const purgeHeaders: PurgeHeaders = { 'X-CSRF-TOKEN': 'csrf', 'If-Match': '"version"', 'X-Request-ID': 'request-id' };
// @ts-expect-error a purge without its preallocated request correlation is invalid
const missingPurgeCorrelation: PurgeHeaders = { 'X-CSRF-TOKEN': 'csrf', 'If-Match': '"version"' };
type CorrelatedDeleteStatus = paths['/api/v1/trash/{id}/operations/{requestId}']['get']['responses'][200]['content']['application/json'];
const correlatedReceipt: CorrelatedDeleteStatus = receipt;
void [purgeHeaders, missingPurgeCorrelation, correlatedReceipt];

// D7: search uses typed criteria, numeric relevance and an explicitly nullable hit.
type SearchQuery = NonNullable<paths['/api/v1/search']['get']['parameters']['query']>;
type SearchPage = paths['/api/v1/search']['get']['responses'][200]['content']['application/json'];
type SearchItem = SearchPage['items'][number];
const searchCriteria: SearchQuery = { q: 'a', mode: 'full', sort: 'relevance', limit: 50, tagIds: ['tag'] };
// @ts-expect-error search is not a semantic/AI search endpoint
const invalidSearchMode: SearchQuery = { mode: 'semantic' };
const searchScore: SearchItem['score'] = 1;
// @ts-expect-error numeric scores are returned as JSON numbers
const invalidSearchScore: SearchItem['score'] = '1';
const emptyHit: SearchItem['hit'] = null;
const searchHit: SearchItem['hit'] = { page: 1, term: 'a' };
void [searchCriteria, invalidSearchMode, searchScore, invalidSearchScore, emptyHit, searchHit];

// The overview carries a compact aggregate status, not transcript pages.
const knownTranscriptStatus: components['schemas']['DocumentDto']['transcriptStatus'] = 'edited';
// @ts-expect-error only documented aggregate states are valid
const invalidTranscriptStatus: components['schemas']['DocumentDto']['transcriptStatus'] = 'unknown';
void [knownTranscriptStatus, invalidTranscriptStatus];
