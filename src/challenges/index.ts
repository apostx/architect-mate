import type { Registry } from "solution-validator";
import aDatabaseThatSurvivesAZoneFailure from "./a-database-that-survives-a-zone-failure.json";
import absorbOrderSpikesWithAQueue from "./absorb-order-spikes-with-a-queue.json";
import { type Challenge, parseChallenge } from "./challenge";
import connectTwoVpcs from "./connect-two-vpcs.json";
import containersInTwoZones from "./containers-in-two-zones.json";
import everyOrderReachesEveryService from "./every-order-reaches-every-service.json";
import fanOutEveryOrder from "./fan-out-every-order.json";
import { type GlossaryTerm, parseGlossary } from "./glossary";
import glossaryFile from "./glossary.json";
import highlyAvailableWebTier from "./highly-available-web-tier.json";
import keepACopyOfTheOrdersInAnotherRegion from "./keep-a-copy-of-the-orders-in-another-region.json";
import keepSessionsInASharedCache from "./keep-sessions-in-a-shared-cache.json";
import keepThePaymentKeyInASecret from "./keep-the-payment-key-in-a-secret.json";
import neverLoseAFailedOrder from "./never-lose-a-failed-order.json";
import oneBackupPlanForEveryStore from "./one-backup-plan-for-every-store.json";
import onlySignedInCustomersSeeTheirOrders from "./only-signed-in-customers-see-their-orders.json";
import privateAccessToObjectStorage from "./private-access-to-object-storage.json";
import privateServersDownloadUpdates from "./private-servers-download-updates.json";
import protectTheOrdersData from "./protect-the-orders-data.json";
import readASecretWithoutTheInternet from "./read-a-secret-without-the-internet.json";
import routeOrderEventsWithEventbridge from "./route-order-events-with-eventbridge.json";
import serverlessOrdersApi from "./serverless-orders-api.json";
import shareFilesBetweenServersInTwoZones from "./share-files-between-servers-in-two-zones.json";
import shieldThePublicApi from "./shield-the-public-api.json";
import staticWebsite from "./static-website.json";
import storeContactMessagesWithoutCode from "./store-contact-messages-without-code.json";
import streamEventsToADataLake from "./stream-events-to-a-data-lake.json";
import surviveARegionOutage from "./survive-a-region-outage.json";
import threeTierWebApp from "./three-tier-web-app.json";

/** The challenge files that ship with the game, in play order. */
export const CHALLENGE_FILES: readonly unknown[] = [
  serverlessOrdersApi,
  staticWebsite,
  threeTierWebApp,
  highlyAvailableWebTier,
  privateServersDownloadUpdates,
  protectTheOrdersData,
  onlySignedInCustomersSeeTheirOrders,
  absorbOrderSpikesWithAQueue,
  streamEventsToADataLake,
  fanOutEveryOrder,
  storeContactMessagesWithoutCode,
  privateAccessToObjectStorage,
  aDatabaseThatSurvivesAZoneFailure,
  containersInTwoZones,
  keepACopyOfTheOrdersInAnotherRegion,
  surviveARegionOutage,
  keepThePaymentKeyInASecret,
  everyOrderReachesEveryService,
  shieldThePublicApi,
  neverLoseAFailedOrder,
  keepSessionsInASharedCache,
  shareFilesBetweenServersInTwoZones,
  routeOrderEventsWithEventbridge,
  oneBackupPlanForEveryStore,
  readASecretWithoutTheInternet,
  connectTwoVpcs,
];

/**
 * Parses the bundled challenges. They are validated in tests, so an invalid one is a programming
 * error and throws.
 */
export function loadChallenges(registry: Registry): Challenge[] {
  const concepts = new Set(loadGlossary().map((term) => term.id));
  return CHALLENGE_FILES.map((file, index) => {
    const parsed = parseChallenge(file, registry, concepts);
    if (!parsed.ok) {
      const problems = [...parsed.errors, ...parsed.taskFindings.map((f) => f.message)];
      throw new Error(`Challenge ${index} is invalid: ${problems.join(" ")}`);
    }
    return parsed.challenge;
  });
}

/** The glossary file that ships with the game, as data for the tests. */
export const GLOSSARY_FILE: unknown = glossaryFile;

/** The shared glossary. It is validated in tests, so an invalid one throws. */
export function loadGlossary(): GlossaryTerm[] {
  const parsed = parseGlossary(glossaryFile);
  if (!parsed.ok) throw new Error(`The glossary is invalid: ${parsed.errors.join(" ")}`);
  return [...parsed.terms];
}
