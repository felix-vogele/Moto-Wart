/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { createClient } from "@supabase/supabase-js";

// Diese beiden Werte sind der "anon" Public-Key (kein Geheimnis) plus
// die Projekt-URL — findest du in Supabase unter Project Settings -> API.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
