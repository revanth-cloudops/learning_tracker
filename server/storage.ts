import fs from 'fs';
import path from 'path';
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  HeadBucketCommand,
} from '@aws-sdk/client-s3';
import {
  INITIAL_WORKSPACE_STATE,
  serializeDevopsResumeJSON,
  type StorageStatus,
  type WorkspaceState,
} from '../src/lib/Devops_resume.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_STATE_FILE = path.resolve(DATA_DIR, 'workspace_state.json');
const LOCAL_RESUME_FILE = path.resolve(DATA_DIR, 'Devops_resume.json');

interface S3Config {
  bucket: string;
  region: string;
  prefix: string;
}

function getS3Config(): S3Config | null {
  const bucket = (process.env.AWS_S3_BUCKET || '').trim();
  if (!bucket) return null;
  const region = (process.env.AWS_REGION || 'us-east-1').trim();
  const rawPrefix = (process.env.AWS_S3_PREFIX || 'devops-hub/').trim();
  const prefix = rawPrefix.endsWith('/') ? rawPrefix : `${rawPrefix}/`;
  return { bucket, region, prefix };
}

function createS3Client(region: string): S3Client {
  const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || '').trim();

  // When running on AWS EKS with IRSA, AWS SDK automatically resolves pod IAM credentials.
  // When running outside EKS with explicit env credentials, supply them cleanly.
  if (accessKeyId && secretAccessKey) {
    return new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return new S3Client({ region });
}

function ensureLocalDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalState(): WorkspaceState {
  ensureLocalDataDir();
  if (!LOCAL_STATE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid local state path.');
  }
  if (!fs.existsSync(LOCAL_STATE_FILE)) {
    writeLocalState(INITIAL_WORKSPACE_STATE);
    return INITIAL_WORKSPACE_STATE;
  }
  const raw = fs.readFileSync(LOCAL_STATE_FILE, 'utf-8');
  return JSON.parse(raw) as WorkspaceState;
}

function writeLocalState(state: WorkspaceState): void {
  ensureLocalDataDir();
  if (
    !LOCAL_STATE_FILE.startsWith(DATA_DIR + path.sep) ||
    !LOCAL_RESUME_FILE.startsWith(DATA_DIR + path.sep)
  ) {
    throw new Error('Invalid local storage path.');
  }
  fs.writeFileSync(LOCAL_STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  fs.writeFileSync(LOCAL_RESUME_FILE, serializeDevopsResumeJSON(state), 'utf-8');
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const s3Config = getS3Config();
  if (!s3Config) {
    return {
      mode: 'server-file',
      connected: true,
      message:
        'Web server storage active. Set AWS_S3_BUCKET & AWS_REGION in server environment (or attach EKS IRSA) to enable live Amazon S3 persistence.',
    };
  }

  try {
    const client = createS3Client(s3Config.region);
    await client.send(new HeadBucketCommand({ Bucket: s3Config.bucket }));
    return {
      mode: 'aws-s3',
      connected: true,
      bucket: s3Config.bucket,
      region: s3Config.region,
      prefix: s3Config.prefix,
      lastSyncedAt: new Date().toISOString(),
      message: `Connected to Amazon S3 (s3://${s3Config.bucket}/${s3Config.prefix})`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unable to reach S3 bucket';
    return {
      mode: 'aws-s3',
      connected: false,
      bucket: s3Config.bucket,
      region: s3Config.region,
      prefix: s3Config.prefix,
      message: `Amazon S3 configured (${s3Config.bucket}) but unreachable: ${detail}. Falling back to local server storage.`,
    };
  }
}

export async function loadWorkspaceState(): Promise<{
  state: WorkspaceState;
  storage: StorageStatus;
}> {
  const s3Config = getS3Config();
  if (s3Config) {
    try {
      const client = createS3Client(s3Config.region);
      const key = `${s3Config.prefix}workspace_state.json`;
      try {
        const res = await client.send(
          new GetObjectCommand({ Bucket: s3Config.bucket, Key: key })
        );
        const bodyText = await res.Body?.transformToString('utf-8');
        if (bodyText) {
          const parsed = JSON.parse(bodyText) as WorkspaceState;
          return {
            state: parsed,
            storage: {
              mode: 'aws-s3',
              connected: true,
              bucket: s3Config.bucket,
              region: s3Config.region,
              prefix: s3Config.prefix,
              lastSyncedAt: parsed.updatedAt || new Date().toISOString(),
              message: `Synced with Amazon S3 (s3://${s3Config.bucket}/${s3Config.prefix})`,
            },
          };
        }
      } catch (getErr: unknown) {
        const code =
          (getErr as { name?: string; Code?: string })?.name ||
          (getErr as { Code?: string })?.Code;
        if (code === 'NoSuchKey' || code === 'NotFound') {
          // Initialize S3 bucket prefix with starter workspace & Devops_resume.json
          await saveWorkspaceState(INITIAL_WORKSPACE_STATE);
          return {
            state: INITIAL_WORKSPACE_STATE,
            storage: {
              mode: 'aws-s3',
              connected: true,
              bucket: s3Config.bucket,
              region: s3Config.region,
              prefix: s3Config.prefix,
              lastSyncedAt: new Date().toISOString(),
              message: `Initialized Amazon S3 (s3://${s3Config.bucket}/${s3Config.prefix})`,
            },
          };
        }
        throw getErr;
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'S3 read error';
      const fallback = readLocalState();
      return {
        state: fallback,
        storage: {
          mode: 'aws-s3',
          connected: false,
          bucket: s3Config.bucket,
          region: s3Config.region,
          prefix: s3Config.prefix,
          message: `S3 unavailable (${detail}). Loaded local server copy.`,
        },
      };
    }
  }

  const local = readLocalState();
  return {
    state: local,
    storage: {
      mode: 'server-file',
      connected: true,
      lastSyncedAt: local.updatedAt,
      message:
        'Web server storage active. Configure AWS_S3_BUCKET in environment for Amazon S3 sync.',
    },
  };
}

export async function saveWorkspaceState(
  state: WorkspaceState
): Promise<StorageStatus> {
  const stamped: WorkspaceState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };

  // Always keep local copy updated as fast cache/fallback
  writeLocalState(stamped);

  const s3Config = getS3Config();
  if (!s3Config) {
    return {
      mode: 'server-file',
      connected: true,
      lastSyncedAt: stamped.updatedAt,
      message: 'Saved to web server storage (Devops_resume.json updated).',
    };
  }

  try {
    const client = createS3Client(s3Config.region);
    await Promise.all([
      client.send(
        new PutObjectCommand({
          Bucket: s3Config.bucket,
          Key: `${s3Config.prefix}workspace_state.json`,
          Body: JSON.stringify(stamped, null, 2),
          ContentType: 'application/json',
        })
      ),
      client.send(
        new PutObjectCommand({
          Bucket: s3Config.bucket,
          Key: `${s3Config.prefix}Devops_resume.json`,
          Body: serializeDevopsResumeJSON(stamped),
          ContentType: 'application/json',
        })
      ),
    ]);

    return {
      mode: 'aws-s3',
      connected: true,
      bucket: s3Config.bucket,
      region: s3Config.region,
      prefix: s3Config.prefix,
      lastSyncedAt: stamped.updatedAt,
      message: `Synced workspace & Devops_resume.json to Amazon S3 (s3://${s3Config.bucket}/${s3Config.prefix})`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'S3 write failed';
    return {
      mode: 'aws-s3',
      connected: false,
      bucket: s3Config.bucket,
      region: s3Config.region,
      prefix: s3Config.prefix,
      lastSyncedAt: stamped.updatedAt,
      message: `Saved locally; Amazon S3 sync failed (${detail}).`,
    };
  }
}
