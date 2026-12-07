-- ============================================================================
-- ALMANAK - Migração da Issue #72: validação de casas_base = largura * altura
-- Garante que toda fase inserida via INSERT possua exatamente largura * altura
-- casas no array JSONB casas_base (índice y * largura + x).
-- ============================================================================

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'fases') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'chk_fases_casas_base_tamanho'
        ) THEN
            ALTER TABLE fases
            ADD CONSTRAINT chk_fases_casas_base_tamanho
            CHECK (jsonb_typeof(casas_base) = 'array' AND jsonb_array_length(casas_base) = largura * altura);
        END IF;
    END IF;
END $$;
