from ml import matching
from ml.eval_matching import metrics


def test_pack_and_script_normalization_and_uncertain_names():
    assert matching.normalize("SUT 1l") == matching.normalize("Сут 1 л")
    catalog = [("milk", "Sut Baraka"), ("salt", "Tuz Zamin")]
    result = matching.tfidf(["Baraka 1l sut", "???", "Zamin tuz 1 кг"], catalog)
    assert [r["family_id"] for r in result] == ["milk", None, "salt"]


def test_pairwise_metrics_include_abstentions():
    preds = [{"family_id": v} for v in ["m", "m", None, None]]
    m = metrics(["milk", "milk", "salt", "salt"], preds)
    assert m["precision"] == 1 and m["recall"] == .5 and m["coverage"] == .5


def test_embeddings_reuse_vector_cache(tmp_path):
    class Api:
        keys = ["test"]
        calls = 0
        def model(self, action):
            assert action == "embedContent"
            return "models/test-embedding"
        def request(self, method, path, json):
            self.calls += 1
            assert path.endswith(":batchEmbedContents")
            terms = [r["content"]["parts"][0]["text"] for r in json["requests"]]
            return {"embeddings": [{"values": [1, 0] if term == "milk" else [0, 1]} for term in terms]}
    path, api = tmp_path / "emb.json", Api()
    catalog = [("m", "Milk"), ("s", "Salt")]
    assert matching.embedding(["Milk"], catalog, api, path)[0]["family_id"] == "m"
    assert matching.embedding(["Milk"], catalog, None, path)[0]["family_id"] == "m"
    assert api.calls == 1
