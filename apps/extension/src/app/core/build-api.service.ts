import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  ApiErrorDto,
  BuildDto,
  BuildListResponse,
  ChannelBuildDto,
  ImportBuildRequest,
  PobCodeDto,
  SaveBuildRequest,
  TreeDataDto,
} from '@poe2-twitch/shared';
import type { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

/** HTTP client for the EBS: build parsing, passive tree and channel builds. */
@Injectable({ providedIn: 'root' })
export class BuildApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiBase;

  parseBuild(request: ImportBuildRequest, jwt: string | null): Observable<BuildDto> {
    return this.http.post<BuildDto>(`${this.apiBase}/api/build/parse`, request, {
      headers: this.authHeaders(jwt),
    });
  }

  /** Passive tree JSON from the EBS. Dev/mock mode uses the bundled asset via `PassiveTreeService`. */
  getTree(version: string, jwt: string | null): Observable<TreeDataDto> {
    return this.http.get<TreeDataDto>(`${this.apiBase}/api/tree/${encodeURIComponent(version)}`, {
      headers: this.authHeaders(jwt),
    });
  }

  /** Active build of a channel as shown to viewers. */
  getActiveBuild(channelId: string, jwt: string | null): Observable<BuildDto> {
    return this.http.get<BuildDto>(`${this.apiBase}/api/channel/${this.encode(channelId)}/build`, {
      headers: this.authHeaders(jwt),
    });
  }

  /** Raw PoB export code of the active build, loaded lazily by the PoB Code tab. */
  getActiveBuildCode(channelId: string, jwt: string | null): Observable<PobCodeDto> {
    return this.http.get<PobCodeDto>(
      `${this.apiBase}/api/channel/${this.encode(channelId)}/build/code`,
      { headers: this.authHeaders(jwt) },
    );
  }

  listBuilds(channelId: string, jwt: string | null): Observable<BuildListResponse> {
    return this.http.get<BuildListResponse>(
      `${this.apiBase}/api/channel/${this.encode(channelId)}/builds`,
      { headers: this.authHeaders(jwt) },
    );
  }

  createBuild(
    channelId: string,
    request: SaveBuildRequest,
    jwt: string | null,
  ): Observable<ChannelBuildDto> {
    return this.http.post<ChannelBuildDto>(
      `${this.apiBase}/api/channel/${this.encode(channelId)}/builds`,
      request,
      { headers: this.authHeaders(jwt) },
    );
  }

  updateBuild(
    channelId: string,
    buildId: string,
    request: SaveBuildRequest,
    jwt: string | null,
  ): Observable<ChannelBuildDto> {
    return this.http.put<ChannelBuildDto>(
      `${this.apiBase}/api/channel/${this.encode(channelId)}/builds/${this.encode(buildId)}`,
      request,
      { headers: this.authHeaders(jwt) },
    );
  }

  deleteBuild(channelId: string, buildId: string, jwt: string | null): Observable<void> {
    return this.http.delete<void>(
      `${this.apiBase}/api/channel/${this.encode(channelId)}/builds/${this.encode(buildId)}`,
      { headers: this.authHeaders(jwt) },
    );
  }

  activateBuild(channelId: string, buildId: string, jwt: string | null): Observable<BuildListResponse> {
    return this.http.put<BuildListResponse>(
      `${this.apiBase}/api/channel/${this.encode(channelId)}/builds/${this.encode(buildId)}/active`,
      null,
      { headers: this.authHeaders(jwt) },
    );
  }

  private encode(value: string): string {
    return encodeURIComponent(value);
  }

  private authHeaders(jwt: string | null): HttpHeaders {
    return jwt ? new HttpHeaders({ 'x-extension-jwt': jwt }) : new HttpHeaders();
  }
}

/** Extracts a readable message from an EBS error response. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as Partial<ApiErrorDto> | null;
    if (body && typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    if (err.status === 0) {
      return 'Cannot reach the EBS server.';
    }
  }
  return fallback;
}

/** True when the EBS responded with the given error code. */
export function hasApiErrorCode(err: unknown, code: string): boolean {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as Partial<ApiErrorDto> | null;
    return body?.error === code;
  }
  return false;
}
