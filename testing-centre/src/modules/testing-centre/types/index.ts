export type TestStatus =
  | 'not_tested'
  | 'queued'
  | 'running'
  | 'passed'
  | 'failed'
  | 'blocked'
  | 'cancelled'
  | 'interrupted'
  | 'not_applicable'
  | 'manual_verification_required';

export const TEST_STATUSES: readonly TestStatus[] = [
  'not_tested',
  'queued',
  'running',
  'passed',
  'failed',
  'blocked',
  'cancelled',
  'interrupted',
  'not_applicable',
  'manual_verification_required',
];

export type TestCategory =
  | 'runtime_compatibility'
  | 'dependency_installation'
  | 'backend_startup'
  | 'frontend_rendering'
  | 'api_connectivity'
  | 'database_identity'
  | 'authentication'
  | 'business_functionality'
  | 'data_persistence'
  | 'restart_recovery';

export const TEST_CATEGORIES: readonly TestCategory[] = [
  'runtime_compatibility',
  'dependency_installation',
  'backend_startup',
  'frontend_rendering',
  'api_connectivity',
  'database_identity',
  'authentication',
  'business_functionality',
  'data_persistence',
  'restart_recovery',
];

/** Exact application identity a run belongs to. */
export interface RunTarget {
  applicationId: string;
  workingCopyId: string;
  applicationRevision: string;
}

export interface ApplicationReference {
  id: string;
  workingCopyId: string;
  revision: string;
  name: string;
  version?: string;
  description?: string;
}

export interface TestDependency {
  testId: string;
  reason?: string;
}

export interface TestDefinition {
  id: string;
  category: TestCategory;
  title: string;
  description: string;
  expectedResult: string;
  dependencies: TestDependency[];
  supportsAutomation: boolean;
}

export type EvidenceKind = 'log' | 'output' | 'screenshot_ref' | 'note';

/** Untrusted plain text, already redacted by the parent. Never rendered as HTML or loaded as a URL. */
export interface TestEvidence {
  id: string;
  label: string;
  kind: EvidenceKind;
  content: string;
}

export interface TestEnvironmentInfo {
  label: string;
  value: string;
}

export type VerificationSource = 'automated' | 'manual';

export type ManualOutcome = 'passed' | 'failed' | 'not_applicable';

/** Authoritative manual record, created and supplied by the parent. */
export interface ManualVerification {
  outcome: ManualOutcome;
  verifiedBy: string;
  recordedAt: string;
  notes?: string;
}

export interface TestResult {
  testId: string;
  status: TestStatus;
  source: VerificationSource;
  actualResult?: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  evidence?: TestEvidence[];
  environment?: TestEnvironmentInfo[];
  failureExplanation?: string;
  recommendedNextAction?: string;
  blockedBy?: string[];
  manualVerification?: ManualVerification;
}

export interface TestProgressInfo {
  completed?: number;
  total?: number;
  percent?: number;
  currentTestId?: string;
  message?: string;
}

export type ExecutionPhase = 'idle' | 'running' | 'cancelling' | 'cancelled' | 'interrupted' | 'completed';

export interface TestExecutionState {
  phase: ExecutionPhase;
  progress?: TestProgressInfo;
  canResume?: boolean;
  interruptionReason?: string;
}

export interface TestRun extends RunTarget {
  id: string;
  startedAt?: string;
  finishedAt?: string;
  trigger?: 'user' | 'scheduled' | 'resume';
  results: TestResult[];
  executionState: TestExecutionState;
}

export type OverallVerificationStatus =
  | 'no_tests'
  | 'revision_mismatch'
  | 'not_started'
  | 'in_progress'
  | 'failed'
  | 'awaiting_manual'
  | 'incomplete'
  | 'passed_automated'
  | 'passed_with_manual';

export interface VerificationSummary {
  counts: Record<TestStatus, number>;
  total: number;
  applicable: number;
  missingResults: number;
  unknownResultIds: string[];
  automatedPassed: number;
  manualPassed: number;
  revisionMatches: boolean;
  overall: OverallVerificationStatus;
  /** True only when every applicable test passed for the exact current revision and the run completed. */
  isVerified: boolean;
  /** Echo of the parent-supplied value; never derived by the module. */
  migrationCompletionVerified: boolean;
}

export interface RunTestsRequest extends RunTarget {}
export interface RetryRequest extends RunTarget { runId: string; testIds: string[]; includeDependents: boolean }
export interface DiagnosticRequest extends RunTarget { runId: string; testId: string }
export interface CancellationRequest extends RunTarget { runId: string }
export interface ResumeRequest extends RunTarget { runId: string; fromTestId?: string }
export interface TechnicalDetailsRequest extends RunTarget { runId: string; testId: string }
export interface ManualVerificationMarkRequest extends RunTarget { runId: string; testId: string }
/** Proposed manual result. The parent adds verifier identity and timestamp and decides whether to accept it. */
export interface ManualVerificationRecordRequest extends RunTarget {
  runId: string;
  testId: string;
  outcome: ManualOutcome;
  notes?: string;
}
export interface HistorySelectionRequest { runId: string }

export type MaybePromise = void | Promise<void>;

export interface TestingCentreCallbacks {
  onRunTests?: (r: RunTestsRequest) => MaybePromise;
  onRetry?: (r: RetryRequest) => MaybePromise;
  onDiagnose?: (r: DiagnosticRequest) => MaybePromise;
  onCancel?: (r: CancellationRequest) => MaybePromise;
  onResume?: (r: ResumeRequest) => MaybePromise;
  onViewTechnicalDetails?: (r: TechnicalDetailsRequest) => MaybePromise;
  onMarkForManualVerification?: (r: ManualVerificationMarkRequest) => MaybePromise;
  onRecordManualVerification?: (r: ManualVerificationRecordRequest) => MaybePromise;
  onSelectHistoryRun?: (r: HistorySelectionRequest) => MaybePromise;
  onPrintReport?: () => MaybePromise;
}

/** Every permission is denied unless the parent sets it to true. */
export interface TestingCentrePermissions {
  canRun?: boolean;
  canRetry?: boolean;
  canDiagnose?: boolean;
  canCancel?: boolean;
  canResume?: boolean;
  canViewTechnicalDetails?: boolean;
  canMarkForManualVerification?: boolean;
  canRecordManualVerification?: boolean;
  canPrintReport?: boolean;
}

export interface TestingCentreLabels {
  title: string;
  runTests: string;
  cancelRun: string;
  resumeRun: string;
  retry: string;
  diagnose: string;
  technicalDetails: string;
  markManual: string;
  recordManual: string;
  printReport: string;
  tabChecklist: string;
  tabHistory: string;
  tabReport: string;
  sourceAutomated: string;
  sourceManual: string;
  progressUnavailable: string;
  migrationNotConfirmed: string;
  migrationConfirmed: string;
  requestFailed: string;
  requestPending: string;
  status: Record<TestStatus, string>;
  category: Record<TestCategory, string>;
  overall: Record<OverallVerificationStatus, string>;
}

export type TestingCentreLabelOverrides = Partial<Omit<TestingCentreLabels, 'status' | 'category' | 'overall'>> & {
  status?: Partial<Record<TestStatus, string>>;
  category?: Partial<Record<TestCategory, string>>;
  overall?: Partial<Record<OverallVerificationStatus, string>>;
};

export interface TestingCentreProps extends TestingCentreCallbacks {
  application: ApplicationReference;
  definitions: TestDefinition[];
  currentRun?: TestRun;
  history?: TestRun[];
  migrationCompletionVerified?: boolean;
  permissions?: TestingCentrePermissions;
  labels?: TestingCentreLabelOverrides;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

export interface DependencyInsight {
  testId: string;
  unmet: { testId: string; title?: string; status: TestStatus | 'unknown_test'; reason?: string }[];
}
