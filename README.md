# 理雀デュエル（Firebase版・アカウント不要）

写真をカードにして、ガチャで集め、デッキを組んでCPUと対戦するカードゲーム。
遊ぶ人はアカウント不要（Firebaseの匿名ログイン）。作ったカードは全員のガチャに入る。
無料枠（Firebase Spark プラン ＋ GitHub Pages）だけで動く。

## ファイル
| ファイル | 中身 |
|---|---|
| index.html | ゲーム本体 |
| fb.js | Firebaseとの接続（編集不要） |
| firebase-config.js | ★自分のFirebase設定を貼る |
| cards.json | カード照合用データ1000枚 |
| firestore.rules | データベースのアクセスルール |

## セットアップ（15分くらい）

### 1. Firebaseプロジェクトを作る
1. https://console.firebase.google.com で「プロジェクトを作成」（Googleアナリティクスは不要）
2. プランは **Spark（無料）のまま**。支払い情報は不要

### 2. 匿名ログインを有効にする
1. 左メニュー「構築 → Authentication」→「始める」
2. 「Sign-in method」で **匿名** を有効にする
3. （任意）**Google** も有効にすると「Googleで引き継ぎ」ボタンで別端末にデータを移せる

### 3. Firestore を作る
1. 「構築 → Firestore Database」→「データベースを作成」
2. ロケーションは `asia-northeast1（東京）`、**本番環境モード**で作成
3. 「ルール」タブを開き、`firestore.rules` の中身をまるごと貼って「公開」

※ Cloud Storage は使わない（無料プランでは使えないため、写真は小さく圧縮してFirestoreに保存する）

### 4. Webアプリを登録して設定を貼る
1. 「プロジェクトの概要」の歯車 →「プロジェクトの設定」→ 下の「マイアプリ」で `</>`（ウェブ）を追加
2. 表示された `firebaseConfig = { ... }` の中身を `firebase-config.js` に貼る
   （apiKey は公開して問題ない値。守りはルールで行う）

### 5. GitHub Pages で公開する
1. GitHub で新しいリポジトリ（Public）を作り、このフォルダのファイルを全部アップロード
2. リポジトリの「Settings → Pages」で Branch を `main` / `/(root)` にして Save
3. 数分で `https://<ユーザー名>.github.io/<リポジトリ名>/` が開けるようになる

### 6. 承認済みドメインを追加する
Firebase「Authentication → 設定 → 承認済みドメイン」に `<ユーザー名>.github.io` を追加。

### 動作確認
- 公開URLを開いて上部に「名無し ・ 所持カード 0枚 …」と出ればOK
- 「サーバーに接続できない」と出たら：firebase-config.js の貼り間違い、匿名ログインの有効化、Firestoreの作成を確認

## 手元で試すとき
`file://` では動かない。フォルダで `python3 -m http.server` を実行し、http://localhost:8000 を開く。
（localhost は最初から承認済みドメインに入っている）

## 無料枠の目安（Spark）
- Firestore：保存 1GiB、読み取り 5万回/日、書き込み 2万回/日、転送 10GiB/月
- 写真1枚は約20〜100KB。カードが数百枚、1日数十人ならまず超えない
- 超えるとその日は読み書きが止まるだけで、勝手に課金はされない

## 仕様メモ
- データはブラウザごとに保存（ブラウザのデータを消すと失われる）。Googleで引き継ぐと複数端末で使える
- カードの削除はFirebaseコンソールの Firestore で `cards` と `imgs` の同じIDの文書を消す
- 作った人以外は他人のカードを変更・削除できない（ルールで制限）
