export {
  AnswerPayloadSchema,
  AnswerValueSchema,
  InteractionTraceSchema,
  MAX_TRIALS,
  TrialSchema,
} from './answer-payload.ts'
export type {
  AnswerPayload,
  AnswerValue,
  InteractionTrace,
  Trial,
} from './answer-payload.ts'

export {
  ColorSchema,
  ENGINES,
  EngineSchema,
  GradeSchema,
  IdentifierSchema,
  LabelSchema,
  Point2DSchema,
  ProseSchema,
  SCHEMA_VERSION,
  STEP_IDS,
  SeedSchema,
  StepIdSchema,
  ViewportSchema,
} from './common.ts'
export type { Engine, Grade, Point2D, StepId, Viewport } from './common.ts'

export { engineOf, ExperimentSpecSchema } from './experiment-spec.ts'
export type { ExperimentSpec } from './experiment-spec.ts'

export {
  DIRECT_PROPORTION_SPEC,
  LINEAR_FUNCTION_SPEC,
  QUADRATIC_FUNCTION_SPEC,
  SAMPLE_SPECS,
} from './fixtures.ts'
export { BALANCE_SPEC, PYTHAGORAS_SPEC, SQUARE_OF_SUM_SPEC } from './fixtures-algebra.ts'
export { DICE_SPEC, MISLEADING_CHART_SPEC } from './fixtures-data.ts'
export { MIDLINE_SPEC, TRIANGLE_ANGLE_SUM_SPEC } from './fixtures-geometry.ts'
export { CUBE_SCALING_SPEC, CYLINDER_NET_SPEC } from './fixtures-solid.ts'

export {
  BooleanParameterSchema,
  ChoiceParameterSchema,
  NumberParameterSchema,
  ParameterSchema,
  ParameterValuesSchema,
} from './parameters.ts'
export type { Parameter, ParameterValue, ParameterValues } from './parameters.ts'

export {
  AlgebraSceneSchema,
  AXIS_START_PARAMETER,
  CHART_KINDS,
  ExpressionSchema,
  Geometry2DSceneSchema,
  Graph2DSceneSchema,
  ProbabilitySceneSchema,
  SceneSchema,
  SOLID_DIMENSIONS,
  SOLIDS,
  Solid3DSceneSchema,
  StatisticsSceneSchema,
  TRIAL_KINDS,
  UNFOLD_PARAMETER,
} from './scenes.ts'
export type { ConstructionStep, Scene, SolidKind } from './scenes.ts'

export {
  ConcludeStepSchema,
  ExperimentStepSchema,
  InteractionGateSchema,
  ObserveStepSchema,
  PredictStepSchema,
  QuestionSchema,
  StepsSchema,
} from './steps.ts'
export type { InteractionGate, Question, Steps } from './steps.ts'
