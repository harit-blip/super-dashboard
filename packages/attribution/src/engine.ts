import type {
  Journey,
  AttributionResult,
  AttributionModel,
  AttributionModelName,
} from '@attribridge/shared';
import { FirstTouchModel } from './models/first-touch';
import { LastTouchModel } from './models/last-touch';
import { LinearModel } from './models/linear';
import { TimeDecayModel } from './models/time-decay';
import { PositionBasedModel } from './models/position-based';
import { DataDrivenModel, type ChannelWeights } from './models/data-driven';

/**
 * AttributionEngine
 *
 * Central orchestrator for all attribution models. Provides a unified interface
 * to run any attribution model against customer journeys.
 *
 * Usage:
 *   const engine = new AttributionEngine();
 *
 *   // Run a single model on a single journey
 *   const results = engine.computeForJourney('linear', journey);
 *
 *   // Run a single model across many journeys
 *   const batchResults = engine.computeBatch('first_touch', journeys);
 *
 *   // Run data-driven attribution (requires all journeys for training)
 *   const ddResults = engine.computeDataDriven(allJourneys);
 */
export class AttributionEngine {
  /** Registry of available attribution models, keyed by model name. */
  private models: Map<string, AttributionModel>;

  /** The data-driven model instance (kept separate for its special workflow). */
  private dataDrivenModel: DataDrivenModel;

  constructor() {
    this.models = new Map<string, AttributionModel>();
    this.dataDrivenModel = new DataDrivenModel();

    // Register all built-in models
    this.registerModel(new FirstTouchModel());
    this.registerModel(new LastTouchModel());
    this.registerModel(new LinearModel());
    this.registerModel(new TimeDecayModel());
    this.registerModel(new PositionBasedModel());
  }

  /**
   * Register an attribution model. Can be used to add custom models or
   * replace built-in ones.
   */
  registerModel(model: AttributionModel): void {
    this.models.set(model.name, model);
  }

  /**
   * Get a list of all registered model names.
   */
  getAvailableModels(): string[] {
    return [...this.models.keys(), this.dataDrivenModel.name];
  }

  /**
   * Run a single attribution model on a single journey.
   *
   * @param modelName - Name of the model (e.g., 'first_touch', 'linear')
   * @param journey - The customer journey to attribute
   * @returns Array of attribution results for each touchpoint
   * @throws Error if the model name is not recognized
   */
  computeForJourney(
    modelName: AttributionModelName,
    journey: Journey
  ): AttributionResult[] {
    if (modelName === 'data_driven') {
      throw new Error(
        'Use computeDataDriven() for data-driven attribution, as it requires ' +
        'all journeys for computing channel weights.'
      );
    }

    const model = this.models.get(modelName);
    if (!model) {
      throw new Error(
        `Unknown attribution model: "${modelName}". ` +
        `Available models: ${this.getAvailableModels().join(', ')}`
      );
    }

    return model.compute(journey);
  }

  /**
   * Run a single attribution model across multiple journeys.
   *
   * @param modelName - Name of the model
   * @param journeys - Array of customer journeys
   * @returns Array of attribution results (flattened across all journeys)
   * @throws Error if the model name is not recognized or is 'data_driven'
   */
  computeBatch(
    modelName: AttributionModelName,
    journeys: Journey[]
  ): AttributionResult[] {
    if (modelName === 'data_driven') {
      throw new Error(
        'Use computeDataDriven() for data-driven attribution, as it requires ' +
        'all journeys for computing channel weights.'
      );
    }

    const model = this.models.get(modelName);
    if (!model) {
      throw new Error(
        `Unknown attribution model: "${modelName}". ` +
        `Available models: ${this.getAvailableModels().join(', ')}`
      );
    }

    return journeys.flatMap((journey) => model.compute(journey));
  }

  /**
   * Run data-driven attribution across all journeys.
   *
   * This is a two-phase process:
   * 1. Compute channel weights from all journeys using the specified method
   *    (currently only 'markov' is supported).
   * 2. Apply those weights to each individual journey.
   *
   * @param allJourneys - All observed customer journeys
   * @param method - The algorithm to use (default: 'markov')
   * @returns Object with channel weights and per-journey attribution results
   */
  computeDataDriven(
    allJourneys: Journey[],
    method: 'markov' = 'markov'
  ): {
    channelWeights: ChannelWeights;
    results: AttributionResult[];
  } {
    if (method !== 'markov') {
      throw new Error(
        `Unknown data-driven method: "${method}". Currently only "markov" is supported.`
      );
    }

    // Phase 1: Compute channel weights from all journeys
    const channelWeights = this.dataDrivenModel.computeMarkovWeights(allJourneys);

    // Phase 2: Apply weights to each individual journey
    const results = allJourneys.flatMap((journey) =>
      this.dataDrivenModel.compute(journey, channelWeights)
    );

    return { channelWeights, results };
  }
}
