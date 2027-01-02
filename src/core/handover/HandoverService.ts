import { wrappedListSchema } from '@/core/http/wrappedListSchema'
import { authenticatedRemoteUrl } from '@/core/http/authenticatedRemoteUrl'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  governanceDocumentSchema,
  type GovernanceDocCategory,
  type GovernanceDocument,
} from '@/core/handover/handoverSchemas'

const documentListSchema = wrappedListSchema(governanceDocumentSchema)

export class HandoverService {
  private readonly remoteById = new Map<string, string>()

  constructor(
    private readonly http: IHttpClient,
    private readonly sessionStore: IAuthSessionStore,
    private readonly mediaCache: IAuthenticatedMediaCache,
  ) {}

  async listPublicDocuments(category?: GovernanceDocCategory): Promise<GovernanceDocument[]> {
    const params = new URLSearchParams()
    params.set('visibility', 'PUBLIC')
    if (category) params.set('category', category)
    const raw = await this.http.request<unknown>(
      `/api/v1/handover/documents?${params.toString()}`,
    )
    return documentListSchema
      .parse(raw)
      .data.filter((doc) => doc.visibility === 'PUBLIC' && !doc.isArchived)
  }

  getDocumentFilePath(documentId: string): string {
    return `/api/v1/handover/documents/${encodeURIComponent(documentId)}/file`
  }

  async fetchDocumentUri(documentId: string): Promise<string> {
    const remote = await authenticatedRemoteUrl(
      this.sessionStore,
      this.getDocumentFilePath(documentId),
    )
    this.remoteById.set(documentId, remote)
    return this.mediaCache.resolveAuthenticatedUri(remote)
  }

  async evictDocument(documentId: string): Promise<void> {
    const remote = this.remoteById.get(documentId)
    if (!remote) return
    await this.mediaCache.evict(remote)
    this.remoteById.delete(documentId)
  }
}
