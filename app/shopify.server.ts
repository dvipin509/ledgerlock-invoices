import "@shopify/shopify-app-react-router/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-react-router/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";
import {
  bootAppUrl,
  credentialsUnavailableResponse,
  resolveAppUrl,
  shopifyApiKey,
  shopifyApiSecret,
  shopifyConfigured,
  shopifyScopes,
} from "./services/env.server";

type ShopifyInstance = ReturnType<typeof shopifyApp>;

const instances = new Map<string, ShopifyInstance>();

function createShopify(appUrl: string): ShopifyInstance {
  const apiKey = shopifyApiKey();
  const apiSecretKey = shopifyApiSecret();
  if (!apiKey || !apiSecretKey) {
    throw credentialsUnavailableResponse();
  }
  return shopifyApp({
    apiKey,
    apiSecretKey,
    apiVersion: ApiVersion.October26,
    scopes: shopifyScopes(),
    appUrl,
    authPathPrefix: "/auth",
    sessionStorage: new PrismaSessionStorage(prisma),
    distribution: AppDistribution.AppStore,
    future: {
      expiringOfflineAccessTokens: true,
    },
    ...(process.env.SHOP_CUSTOM_DOMAIN
      ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
      : {}),
  });
}

function shopifyFor(request?: Request): ShopifyInstance {
  if (!shopifyConfigured()) {
    throw credentialsUnavailableResponse();
  }
  const appUrl = resolveAppUrl(request);
  const existing = instances.get(appUrl);
  if (existing) return existing;
  const created = createShopify(appUrl);
  instances.set(appUrl, created);
  return created;
}

const shopify = new Proxy({} as ShopifyInstance, {
  get(_target, property, receiver) {
    const current = shopifyFor();
    const value = Reflect.get(current, property, receiver);
    return typeof value === "function" ? value.bind(current) : value;
  },
});

export default shopify;
export const apiVersion = ApiVersion.October26;

export const addDocumentResponseHeaders: ShopifyInstance["addDocumentResponseHeaders"] =
  (request, headers) => {
    if (!shopifyConfigured()) return;
    shopifyFor(request).addDocumentResponseHeaders(request, headers);
  };

function requestFromArgs(args: unknown[]): Request | undefined {
  return args[0] instanceof Request ? args[0] : undefined;
}

export const authenticate: ShopifyInstance["authenticate"] = new Proxy(
  {} as ShopifyInstance["authenticate"],
  {
    get(_target, property) {
      const value = Reflect.get(shopifyFor().authenticate, property);
      if (typeof value === "function") {
        return (...args: unknown[]) => {
          const auth = shopifyFor(requestFromArgs(args)).authenticate as unknown as Record<
            PropertyKey,
            unknown
          >;
          const method = auth[property];
          if (typeof method !== "function") {
            throw new Error("Shopify authenticate method is unavailable");
          }
          return method.apply(auth, args);
        };
      }
      if (value && typeof value === "object") {
        return new Proxy(value, {
          get(group, nested) {
            const nestedValue = Reflect.get(group, nested);
            if (typeof nestedValue !== "function") return nestedValue;
            return (...args: unknown[]) => {
              const auth = shopifyFor(requestFromArgs(args)).authenticate as unknown as Record<
                PropertyKey,
                Record<PropertyKey, unknown>
              >;
              const currentGroup = auth[property];
              const method = currentGroup?.[nested];
              if (typeof method !== "function") {
                throw new Error("Shopify authenticate method is unavailable");
              }
              return method.apply(currentGroup, args);
            };
          },
        });
      }
      return value;
    },
  },
);

export const unauthenticated: ShopifyInstance["unauthenticated"] = new Proxy(
  {} as ShopifyInstance["unauthenticated"],
  {
    get(_target, property) {
      const group = Reflect.get(shopifyFor().unauthenticated, property);
      if (!group || typeof group !== "object") return group;
      return new Proxy(group, {
        get(currentGroup, nested) {
          const nestedValue = Reflect.get(currentGroup, nested);
          if (typeof nestedValue !== "function") return nestedValue;
          return (...args: unknown[]) => {
            const current = shopifyFor().unauthenticated as unknown as Record<
              PropertyKey,
              Record<PropertyKey, unknown>
            >;
            const method = current[property]?.[nested];
            if (typeof method !== "function") {
              throw new Error("Shopify unauthenticated method is unavailable");
            }
            return method.apply(current[property], args);
          };
        },
      });
    },
  },
);

export const login = ((...args: Parameters<NonNullable<ShopifyInstance["login"]>>) => {
  const instance = shopifyFor(args[0] instanceof Request ? args[0] : undefined);
  if (!instance.login) {
    throw new Error("Shopify login is unavailable");
  }
  return instance.login(...args);
}) as ShopifyInstance["login"];

export const registerWebhooks: ShopifyInstance["registerWebhooks"] = ((
  ...args: Parameters<ShopifyInstance["registerWebhooks"]>
) => shopifyFor().registerWebhooks(...args)) as ShopifyInstance["registerWebhooks"];

export const sessionStorage: ShopifyInstance["sessionStorage"] = new Proxy(
  {} as ShopifyInstance["sessionStorage"],
  {
    get(_target, property, receiver) {
      const storage = shopifyFor().sessionStorage;
      const value = Reflect.get(storage, property, receiver);
      return typeof value === "function" ? value.bind(storage) : value;
    },
  },
);

export { bootAppUrl };
