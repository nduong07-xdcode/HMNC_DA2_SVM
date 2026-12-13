import csv
from io import StringIO
from math import isfinite
import re
import unicodedata


LABEL_COLUMNS = {"target", "label", "class", "diagnosis", "nhan"}
LABEL_VALUES = {
    "0": 0, "0.0": 0, "m": 0, "malignant": 0, "ac tinh": 0,
    "1": 1, "1.0": 1, "b": 1, "benign": 1, "lanh tinh": 1,
}


def normalize(value):
    decomposed = unicodedata.normalize("NFKD", value.casefold())
    plain = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(plain.replace("_", " ").split())


def feature_aliases(names):
    aliases = {}
    for name in names:
        aliases[name] = name
        if name.startswith(("mean ", "worst ")):
            group, feature = name.split(" ", 1)
            aliases[f"{feature} {group}"] = name
        else:
            feature = name.removesuffix(" error")
            aliases[f"{feature} se"] = name
    return aliases


def read_csv(content, names, limit):
    source = StringIO(content.lstrip("\ufeff"), newline="")
    header_line = next((line for line in source if line.strip()), "")
    source.seek(0)
    delimiter = max((",", ";", "\t"), key=header_line.count)
    reader = csv.reader(source, delimiter=delimiter, strict=True)
    aliases = feature_aliases(names)
    rows = []

    try:
        header = next((row for row in reader if any(cell.strip() for cell in row)), [])
        if not header:
            raise ValueError("Tệp CSV chưa có hàng tiêu đề.")
        columns = {}
        label_index = None
        for index, title in enumerate(header):
            normalized = normalize(title)
            if normalized in LABEL_COLUMNS:
                if label_index is not None:
                    raise ValueError("CSV chỉ được có một cột nhãn.")
                label_index = index
            elif normalized in aliases:
                name = aliases[normalized]
                if name in columns:
                    raise ValueError(f"Cột đặc trưng bị lặp: {name}.")
                columns[name] = index
            elif normalized not in {"", "id"} and not re.fullmatch(r"unnamed: \d+", normalized):
                raise ValueError(f"Cột không nhận diện được: {title[:80]}.")

        missing = [name for name in names if name not in columns]
        if missing:
            raise ValueError("Thiếu cột đặc trưng: " + ", ".join(missing) + ".")

        while True:
            line = reader.line_num + 1
            cells = next(reader, None)
            if cells is None:
                break
            if not any(cell.strip() for cell in cells):
                continue
            if len(cells) != len(header):
                raise ValueError(f"Dòng {line}: số cột không khớp với tiêu đề.")
            if len(rows) == limit:
                raise ValueError(f"CSV chỉ hỗ trợ tối đa {limit} dòng dữ liệu.")

            values = []
            for name in names:
                cell = cells[columns[name]].strip()
                if delimiter == ";":
                    cell = cell.replace(",", ".")
                try:
                    value = float(cell)
                    if not isfinite(value) or value < 0:
                        raise ValueError
                except ValueError as exc:
                    raise ValueError(f"Dòng {line}: {name} phải là số hữu hạn, không âm.") from exc
                values.append(value)

            label = normalize(cells[label_index]) if label_index is not None else ""
            if label and label not in LABEL_VALUES:
                raise ValueError(f"Dòng {line}: nhãn phải là 0/1, M/B, malignant/benign hoặc Ác tính/Lành tính.")
            rows.append((line, values, LABEL_VALUES.get(label)))
    except csv.Error as exc:
        raise ValueError(f"CSV sai định dạng gần dòng {reader.line_num}.") from exc

    if not rows:
        raise ValueError("CSV chưa có dòng dữ liệu.")
    return rows
