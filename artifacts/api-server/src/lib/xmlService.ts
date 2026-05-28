import { XMLParser, XMLValidator } from "fast-xml-parser";

const REQUIRED_FIELDS = [
  "ShipmentId",
  "Vendor",
  "Origin",
  "Destination",
  "Weight",
  "InvoicedAmount",
];

export interface ParsedShipment {
  ShipmentId: string;
  Vendor: string;
  Origin: string;
  Destination: string;
  Status?: string;
  Weight: string;
  InvoicedAmount: string;
  [key: string]: unknown;
}

export function validateXml(xmlContent: string): {
  valid: boolean;
  error?: string;
} {
  const result = XMLValidator.validate(xmlContent);
  if (result !== true) {
    return {
      valid: false,
      error: `XML is not well-formed: ${result.err.msg}`,
    };
  }

  if (!xmlContent.includes("<Shipment>") && !xmlContent.includes("<Shipment ")) {
    return {
      valid: false,
      error: "Invalid XML: Missing required root element <Shipment>",
    };
  }

  for (const field of REQUIRED_FIELDS) {
    if (!xmlContent.includes(`<${field}>`)) {
      return {
        valid: false,
        error: `XML validation failed: Missing required element <${field}>`,
      };
    }
  }

  return { valid: true };
}

export function parseXml(xmlContent: string): ParsedShipment {
  const parser = new XMLParser({
    ignoreAttributes: true,
    parseTagValue: true,
    trimValues: true,
  });

  const result = parser.parse(xmlContent);
  const shipment = result.Shipment as ParsedShipment;

  if (!shipment) {
    throw new Error("XML parsing failed: No <Shipment> root element found");
  }

  return shipment;
}

export function checkBilling(s: ParsedShipment): {
  billingFlag: boolean;
  calculatedAmount: number;
} {
  const weight = parseFloat(String(s.Weight)) || 0;
  const invoiced = parseFloat(String(s.InvoicedAmount)) || 0;
  const RATE_PER_KG = 5.5;
  const calculatedAmount = parseFloat((weight * RATE_PER_KG).toFixed(2));
  const diff = Math.abs(invoiced - calculatedAmount);
  const billingFlag = diff > calculatedAmount * 0.1;
  return { billingFlag, calculatedAmount };
}

export function checkConsistency(s: ParsedShipment): {
  consistencyFlag: boolean;
  flagReasons: string[];
} {
  const reasons: string[] = [];

  if (!s.ShipmentId || String(s.ShipmentId).trim() === "") {
    reasons.push("Missing ShipmentId");
  }
  if (!s.Vendor || String(s.Vendor).trim() === "") {
    reasons.push("Missing Vendor name");
  }
  if (!s.Origin || String(s.Origin).trim() === "") {
    reasons.push("Missing Origin");
  }
  if (!s.Destination || String(s.Destination).trim() === "") {
    reasons.push("Missing Destination");
  }
  if (s.Origin && s.Destination && s.Origin === s.Destination) {
    reasons.push("Origin and Destination are identical");
  }

  const weight = parseFloat(String(s.Weight));
  if (isNaN(weight) || weight <= 0) {
    reasons.push("Invalid or missing Weight");
  }
  if (weight > 50000) {
    reasons.push(`Unusually high weight: ${weight}kg`);
  }

  const invoiced = parseFloat(String(s.InvoicedAmount));
  if (isNaN(invoiced) || invoiced < 0) {
    reasons.push("Invalid or missing InvoicedAmount");
  }

  const validStatuses = ["Pending", "In Transit", "Delivered", "Exception"];
  if (s.Status && !validStatuses.includes(String(s.Status))) {
    reasons.push(`Unknown status value: ${s.Status}`);
  }

  return {
    consistencyFlag: reasons.length > 0,
    flagReasons: reasons,
  };
}
