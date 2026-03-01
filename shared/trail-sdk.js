// TrailSDK 最小実装
// 本番環境ではTRAIL GP3バックエンドと連携する。
// ここではローカル動作用のスタブとして実装。
window.TrailSDK = {
  _config: null,

  ready: function(config) {
    this._config = config;
    console.log('[TrailSDK] ready:', config.gameId);
  },

  gameOver: function(result) {
    console.log('[TrailSDK] gameOver:', JSON.stringify(result));
    // result: { score: number, correct: number, total: number }
    // 本番ではここでAPIにPOSTする
  }
};
