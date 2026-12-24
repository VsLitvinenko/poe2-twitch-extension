import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { BuildDto, ImportBuildRequest, TreeDataDto } from '@poe2-twitch/shared';
import type { Observable } from 'rxjs';

/**
 * HTTP client for the EBS.
 * M1–M3 run on mocks; `apiBase` stays empty until the extension is wired to the deployed EBS (M5),
 * in which case the passive tree is loaded from the bundled static asset (`public/tree/`).
 */
@Injectable({ providedIn: 'root' })
export class BuildApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '';

  parseBuild(request: ImportBuildRequest, jwt: string | null): Observable<BuildDto> {
    return this.http.post<BuildDto>(`${this.apiBase}/api/build/parse`, request, {
      headers: this.authHeaders(jwt),
    });
  }

  getTree(version: string, jwt: string | null): Observable<TreeDataDto> {
    const url = this.apiBase
      ? `${this.apiBase}/api/tree/${encodeURIComponent(version)}`
      : `tree/${encodeURIComponent(version)}.json`;
    return this.http.get<TreeDataDto>(url, { headers: this.authHeaders(jwt) });
  }

  private authHeaders(jwt: string | null): HttpHeaders {
    return jwt ? new HttpHeaders({ 'x-extension-jwt': jwt }) : new HttpHeaders();
  }
}
