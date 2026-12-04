#!/usr/bin/env python3
"""Valida um catálogo de tools (formato OpenAI chat completions) contra as regras de strict mode.

Uso: python3 -I validar_strict.py catalogo_2_1.json

Regras verificadas, em todo nó do schema (recursivo, inclusive $defs e ramos de anyOf):
  1. todo objeto tem additionalProperties: false e required == todas as propriedades;
  2. $ref só para #/$defs/<Nome>, sem palavras-chave irmãs, e o $defs existe DENTRO de parameters da mesma tool;
  3. $defs só na raiz de parameters; todo $defs declarado é usado;
  4. palavras-chave proibidas (default, oneOf, allOf, not, patternProperties, minLength, maxLength, const, ...);
  5. palavras-chave fora do tipo (format em integer, items em object, minimum em string, ...);
  6. profundidade máxima 5 (contando properties e items; anyOf e $ref não somam);
  7. enum consistente com o tipo (string → str, integer → int, null só se o tipo inclui null; tipo nullable com enum exige null no enum);
  8. todo nó tem type, $ref ou anyOf; anyOf com pelo menos 2 ramos distintos;
  9. formatos de string permitidos (date, date-time, time, uuid, email, hostname, ipv4, ipv6, duration);
 10. função: type function, strict true, nome ^[a-zA-Z0-9_-]{1,64}$ único, descrição não vazia com até 1024 caracteres;
 11. até 100 propriedades por tool.
Saída: "OK <n> tools" e código 0, ou lista de erros e código 1.
"""
import json
import re
import sys

MAX_PROFUNDIDADE = 5
MAX_PROPRIEDADES = 100
MAX_DESCRICAO = 1024
RE_NOME = re.compile(r"^[a-zA-Z0-9_-]{1,64}$")
RE_REF = re.compile(r"^#/\$defs/([A-Za-z_][A-Za-z0-9_]*)$")

TIPOS = {"object", "string", "integer", "number", "boolean", "array", "null"}
FORMATOS = {"date", "date-time", "time", "uuid", "email", "hostname", "ipv4", "ipv6", "duration"}

COMUNS = {"type", "description", "title", "enum"}
POR_TIPO = {
    "object": {"properties", "required", "additionalProperties"},
    "string": {"format", "pattern"},
    "integer": {"minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf"},
    "number": {"minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf"},
    "array": {"items", "minItems", "maxItems"},
    "boolean": set(),
    "null": set(),
}
PROIBIDAS = {
    "default", "oneOf", "allOf", "not", "patternProperties", "minLength", "maxLength", "const", "uniqueItems",
    "minProperties", "maxProperties", "dependencies", "dependentRequired", "if", "then", "else", "contains",
    "additionalItems", "propertyNames", "examples", "$schema", "$id", "definitions", "readOnly", "writeOnly",
    "unevaluatedProperties", "prefixItems",
}
PY_TIPO = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "null": type(None)}


class Erros(list):
    def add(self, caminho, msg):
        self.append(f"{caminho}: {msg}")


def tipos_de(no):
    t = no.get("type")
    if t is None:
        return []
    return list(t) if isinstance(t, list) else [t]


def valor_bate(valor, tipo):
    if tipo == "null":
        return valor is None
    if tipo == "boolean":
        return isinstance(valor, bool)
    if tipo == "integer":
        return isinstance(valor, int) and not isinstance(valor, bool)
    if tipo == "number":
        return isinstance(valor, (int, float)) and not isinstance(valor, bool)
    if tipo == "string":
        return isinstance(valor, str)
    return False


def validar_no(no, caminho, profundidade, defs, usados, erros, raiz=False):
    if not isinstance(no, dict):
        erros.add(caminho, "nó de schema não é objeto JSON")
        return
    if profundidade > MAX_PROFUNDIDADE:
        erros.add(caminho, f"profundidade {profundidade} > {MAX_PROFUNDIDADE}")
        return

    chaves = set(no.keys())
    for k in chaves & PROIBIDAS:
        erros.add(caminho, f"palavra-chave proibida no strict mode: {k}")
    if "$defs" in chaves and not raiz:
        erros.add(caminho, "$defs só pode aparecer na raiz de parameters")

    # $ref
    if "$ref" in no:
        irmas = chaves - {"$ref"}
        if irmas:
            erros.add(caminho, f"$ref não aceita palavras-chave irmãs: {sorted(irmas)}")
        m = RE_REF.match(str(no["$ref"]))
        if not m:
            erros.add(caminho, f"$ref inválido (só #/$defs/Nome): {no['$ref']!r}")
            return
        nome = m.group(1)
        if nome not in defs:
            erros.add(caminho, f"$ref para #/$defs/{nome} sem $defs correspondente dentro de parameters desta tool")
            return
        if nome not in usados:
            usados.add(nome)
            validar_no(defs[nome], f"{caminho} -> $defs/{nome}", profundidade, defs, usados, erros)
        return

    # anyOf
    if "anyOf" in no:
        extras = chaves - {"anyOf", "description", "title"}
        if extras:
            erros.add(caminho, f"anyOf só aceita description como irmã; encontrado: {sorted(extras)}")
        ramos = no["anyOf"]
        if not isinstance(ramos, list) or len(ramos) < 2:
            erros.add(caminho, "anyOf precisa de pelo menos 2 ramos")
            return
        vistos = []
        for idx, ramo in enumerate(ramos):
            chave = json.dumps(ramo, sort_keys=True)
            if chave in vistos:
                erros.add(f"{caminho}/anyOf[{idx}]", "ramo duplicado")
            vistos.append(chave)
            validar_no(ramo, f"{caminho}/anyOf[{idx}]", profundidade, defs, usados, erros)
        return

    tipos = tipos_de(no)
    if not tipos:
        erros.add(caminho, "nó sem type, $ref ou anyOf")
        return
    for t in tipos:
        if t not in TIPOS:
            erros.add(caminho, f"type desconhecido: {t!r}")
    if len(tipos) != len(set(tipos)):
        erros.add(caminho, "type com valores repetidos")
    if len(tipos) > 1 and "null" not in tipos:
        erros.add(caminho, "type em lista só é aceito para marcar nullable (deve incluir null)")
    if len(tipos) > 2:
        erros.add(caminho, "type em lista com mais de um tipo não nulo; use anyOf")

    permitidas = set(COMUNS) | ({"$defs"} if raiz else set())
    for t in tipos:
        permitidas |= POR_TIPO.get(t, set())
    for k in sorted(chaves - permitidas):
        if k not in PROIBIDAS:
            erros.add(caminho, f"palavra-chave {k!r} não permitida para type {tipos}")

    desc = no.get("description")
    if desc is not None and (not isinstance(desc, str) or not desc.strip()):
        erros.add(caminho, "description vazia")

    # enum
    if "enum" in no:
        en = no["enum"]
        if not isinstance(en, list) or not en:
            erros.add(caminho, "enum precisa ser lista não vazia")
        else:
            if len(en) != len({json.dumps(v) for v in en}):
                erros.add(caminho, "enum com valores repetidos")
            for v in en:
                if not any(valor_bate(v, t) for t in tipos):
                    erros.add(caminho, f"valor de enum {v!r} não bate com type {tipos}")
            if "null" in tipos and None not in en:
                erros.add(caminho, "type inclui null mas enum não inclui null (o modelo não conseguiria mandar null)")
            if "object" in tipos or "array" in tipos:
                erros.add(caminho, "enum não é aceito em object ou array")

    # string
    if "format" in no and no["format"] not in FORMATOS:
        erros.add(caminho, f"format não suportado: {no['format']!r}")
    if "pattern" in no:
        try:
            re.compile(no["pattern"])
        except re.error as e:
            erros.add(caminho, f"pattern inválido: {e}")

    # número
    for k in ("minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf"):
        if k in no and (isinstance(no[k], bool) or not isinstance(no[k], (int, float))):
            erros.add(caminho, f"{k} precisa ser numérico")
    if "minimum" in no and "maximum" in no and no["minimum"] > no["maximum"]:
        erros.add(caminho, "minimum > maximum")

    # array
    if "array" in tipos:
        if "items" not in no:
            erros.add(caminho, "array sem items")
        else:
            validar_no(no["items"], f"{caminho}/items", profundidade + 1, defs, usados, erros)
        for k in ("minItems", "maxItems"):
            if k in no and (isinstance(no[k], bool) or not isinstance(no[k], int) or no[k] < 0):
                erros.add(caminho, f"{k} precisa ser inteiro não negativo")
        if "minItems" in no and "maxItems" in no and no["minItems"] > no["maxItems"]:
            erros.add(caminho, "minItems > maxItems")

    # objeto
    if "object" in tipos:
        if no.get("additionalProperties") is not False:
            erros.add(caminho, "objeto sem additionalProperties: false")
        props = no.get("properties")
        if not isinstance(props, dict):
            erros.add(caminho, "objeto sem properties")
            props = {}
        req = no.get("required")
        if not isinstance(req, list):
            erros.add(caminho, "objeto sem required")
            req = []
        faltam = [p for p in props if p not in req]
        sobram = [r for r in req if r not in props]
        if faltam:
            erros.add(caminho, f"propriedades fora de required (strict exige todas): {faltam}")
        if sobram:
            erros.add(caminho, f"required cita propriedades inexistentes: {sobram}")
        if len(req) != len(set(req)):
            erros.add(caminho, "required com repetição")
        for nome, sub in props.items():
            if not isinstance(nome, str) or not nome:
                erros.add(caminho, f"nome de propriedade inválido: {nome!r}")
            validar_no(sub, f"{caminho}/{nome}", profundidade + 1, defs, usados, erros)


def contar_propriedades(no):
    if isinstance(no, dict):
        total = len(no["properties"]) if isinstance(no.get("properties"), dict) else 0
        return total + sum(contar_propriedades(v) for k, v in no.items() if k != "enum")
    if isinstance(no, list):
        return sum(contar_propriedades(v) for v in no)
    return 0


def validar_tool(tool, idx, nomes, erros):
    base = f"tools[{idx}]"
    if not isinstance(tool, dict):
        erros.add(base, "tool não é objeto")
        return
    if tool.get("type") != "function":
        erros.add(base, "type deve ser 'function'")
    fn = tool.get("function")
    if not isinstance(fn, dict):
        erros.add(base, "sem bloco function")
        return
    extras = set(tool) - {"type", "function"}
    if extras:
        erros.add(base, f"chaves fora do padrão OpenAI: {sorted(extras)}")
    extras_fn = set(fn) - {"name", "description", "strict", "parameters"}
    if extras_fn:
        erros.add(base, f"function com chaves fora do padrão OpenAI: {sorted(extras_fn)}")

    nome = fn.get("name")
    if not isinstance(nome, str) or not RE_NOME.match(nome):
        erros.add(base, f"nome inválido: {nome!r}")
    elif nome in nomes:
        erros.add(base, f"nome duplicado: {nome}")
    else:
        nomes.add(nome)
    base = f"{nome or base}"

    desc = fn.get("description")
    if not isinstance(desc, str) or not desc.strip():
        erros.add(base, "description obrigatória")
    elif len(desc) > MAX_DESCRICAO:
        erros.add(base, f"description com {len(desc)} caracteres (máximo {MAX_DESCRICAO})")
    if fn.get("strict") is not True:
        erros.add(base, "strict deve ser true")

    params = fn.get("parameters")
    if not isinstance(params, dict):
        erros.add(base, "parameters ausente")
        return
    if params.get("type") != "object":
        erros.add(f"{base}/parameters", "raiz de parameters deve ter type object")
    defs = params.get("$defs", {})
    if not isinstance(defs, dict):
        erros.add(f"{base}/parameters", "$defs deve ser objeto")
        defs = {}
    for nome_def in defs:
        if not re.match(r"^[A-Za-z_][A-Za-z0-9_]*$", nome_def):
            erros.add(f"{base}/parameters/$defs", f"nome de $defs inválido: {nome_def!r}")

    usados = set()
    validar_no(params, f"{base}/parameters", 0, defs, usados, erros, raiz=True)
    nao_usados = sorted(set(defs) - usados)
    if nao_usados:
        erros.add(f"{base}/parameters/$defs", f"$defs declarados e não usados: {nao_usados}")

    total = contar_propriedades(params)
    if total > MAX_PROPRIEDADES:
        erros.add(base, f"{total} propriedades no total (máximo seguro {MAX_PROPRIEDADES})")


def main(argv):
    if len(argv) != 2:
        print("uso: python3 -I validar_strict.py catalogo.json", file=sys.stderr)
        return 2
    try:
        with open(argv[1], encoding="utf-8") as f:
            catalogo = json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        print(f"ERRO: não consegui ler {argv[1]}: {e}", file=sys.stderr)
        return 1
    if isinstance(catalogo, dict) and isinstance(catalogo.get("tools"), list):
        catalogo = catalogo["tools"]
    if not isinstance(catalogo, list) or not catalogo:
        print("ERRO: o arquivo precisa ser um array de tools {type: function, function: {...}}", file=sys.stderr)
        return 1

    erros = Erros()
    nomes = set()
    for idx, tool in enumerate(catalogo):
        validar_tool(tool, idx, nomes, erros)

    if erros:
        print(f"FALHOU: {len(erros)} erro(s) em {argv[1]}")
        for e in erros:
            print("  -", e)
        return 1
    print(f"OK {len(catalogo)} tools")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
