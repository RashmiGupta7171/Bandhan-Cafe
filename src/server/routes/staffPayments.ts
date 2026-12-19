import { Router } from "express";
import { supabaseClient } from "../infra/supabase";

const STAFF_PAYMENTS_TABLE = "staff_payments";
const PAYMENT_TYPES = ["salary", "personal"] as const;

interface StaffPaymentInput {
  date: string;
  name: string;
  description: string;
  type: (typeof PAYMENT_TYPES)[number];
  amount: number;
}

const parsePaymentInput = (body: unknown): StaffPaymentInput | null => {
  if (!body || typeof body !== "object") {
    return null;
  }

  const { date, name, description, type, amount } = body as Record<
    string,
    unknown
  >;
  const parsedDate =
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T00:00:00.000Z`)
      : null;

  if (
    !parsedDate ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date ||
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 100 ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof type !== "string" ||
    !PAYMENT_TYPES.includes(type as (typeof PAYMENT_TYPES)[number]) ||
    typeof amount !== "number" ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    return null;
  }

  return {
    date,
    name: name.trim(),
    description: description.trim(),
    type: type as (typeof PAYMENT_TYPES)[number],
    amount,
  };
};

export const staffPaymentRoutes = (): Router => {
  const app = Router();

  app.get("/", async (_req, res) => {
    try {
      const { data, error } = await supabaseClient
        .from(STAFF_PAYMENTS_TABLE)
        .select("*")
        .order("date", { ascending: false })
        .order("id", { ascending: false });

      if (error) {
        console.error("Supabase error (GET /staff-payments):", error);
        return res
          .status(502)
          .json({ error: "Failed to fetch staff payments" });
      }

      return res.json({ payments: data ?? [] });
    } catch (error) {
      console.error("Error fetching staff payments:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/", async (req, res) => {
    const payment = parsePaymentInput(req.body);
    if (!payment) {
      return res.status(400).json({ error: "Invalid staff payment details" });
    }

    try {
      const { data, error } = await supabaseClient
        .from(STAFF_PAYMENTS_TABLE)
        .insert(payment)
        .select("*")
        .single();

      if (error || !data) {
        console.error(
          "Supabase error (POST /staff-payments):",
          error || "No payment returned",
        );
        return res.status(502).json({ error: "Failed to save staff payment" });
      }

      return res.status(201).json({ payment: data });
    } catch (error) {
      console.error("Error creating staff payment:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const payment = parsePaymentInput(req.body);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid staff payment id" });
    }
    if (!payment) {
      return res.status(400).json({ error: "Invalid staff payment details" });
    }

    try {
      const { data, error } = await supabaseClient
        .from(STAFF_PAYMENTS_TABLE)
        .update(payment)
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (error) {
        console.error("Supabase error (PUT /staff-payments/:id):", error);
        return res
          .status(502)
          .json({ error: "Failed to update staff payment" });
      }
      if (!data) {
        return res.status(404).json({ error: "Staff payment not found" });
      }

      return res.json({ payment: data });
    } catch (error) {
      console.error("Error updating staff payment:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid staff payment id" });
    }

    try {
      const { data, error } = await supabaseClient
        .from(STAFF_PAYMENTS_TABLE)
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) {
        console.error("Supabase error (DELETE /staff-payments/:id):", error);
        return res
          .status(502)
          .json({ error: "Failed to delete staff payment" });
      }
      if (!data) {
        return res.status(404).json({ error: "Staff payment not found" });
      }

      return res.json({ message: "Staff payment deleted successfully" });
    } catch (error) {
      console.error("Error deleting staff payment:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  return app;
};
