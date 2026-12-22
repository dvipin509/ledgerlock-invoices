type ShopifyGlobal = {
  idToken?: () => Promise<string>;
};

function shopifyGlobal(): ShopifyGlobal | undefined {
  return (globalThis as { shopify?: ShopifyGlobal }).shopify;
}

export function filenameFromContentDisposition(
  header: string | null,
  fallback: string,
): string {
  if (!header) return fallback;

  const utfMatch = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(header);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1].trim().replace(/^"+|"+$/g, ""));
    } catch {
      // Fall through to the quoted or plain filename.
    }
  }

  const quotedMatch = /filename\s*=\s*"([^"]+)"/i.exec(header);
  if (quotedMatch?.[1]) return quotedMatch[1];

  const plainMatch = /filename\s*=\s*([^;]+)/i.exec(header);
  if (plainMatch?.[1]) return plainMatch[1].trim().replace(/^"+|"+$/g, "");

  return fallback;
}

export async function authenticatedDownloadFetch(url: string): Promise<Response> {
  const headers = new Headers();
  const idToken = shopifyGlobal()?.idToken;
  if (idToken) {
    const token = await idToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    method: "GET",
    headers,
    credentials: "same-origin",
  });
}

export async function downloadAuthenticatedFile(
  url: string,
  fallbackFilename: string,
): Promise<void> {
  const response = await authenticatedDownloadFetch(url);
  if (!response.ok) {
    const message = (await response.text()).trim();
    throw new Error(message || `Download failed (${response.status})`);
  }

  const contentType = response.headers.get("Content-Type") ?? "";
  if (contentType.includes("text/html")) {
    throw new Error(
      "The download could not be authenticated. Reload LedgerLock and try again.",
    );
  }

  const blob = await response.blob();
  const filename = filenameFromContentDisposition(
    response.headers.get("Content-Disposition"),
    fallbackFilename,
  );
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
