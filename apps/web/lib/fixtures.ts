import fixturesJson from "./generated/fixtures.json";
import goldenJson from "./generated/golden.json";
import type { ModelResult } from "@landed/engine";
import type { Fixture } from "./model";

export const FIXTURES = fixturesJson as unknown as Fixture[];
export const GOLDEN = goldenJson as unknown as Record<string, ModelResult>;
export const fixtureById = (id: string | null) => FIXTURES.find((f) => f.id === id);
