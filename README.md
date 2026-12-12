# New API Wallet for DeepSeek Harness

在 DeepSeek Harness（DSH）Web 侧边栏查看 [New API](https://github.com/Calcium-Ion/new-api) 网关的余额和消费账本。金额来自网关实际记账的 `quota`，而不是根据 token 和单价估算。

![New API Wallet 面板](docs/效果图.png)

## 功能

- 查看余额、今日实扣、累计用量和近 4 周每日消费。
- 按模型、令牌查看今日消费，并筛选用量和最近调用明细。
- 查看输入、输出、缓存命中和缓存写入的用量及金额。
- 支持最多 8 个账号汇总；任一账号余额低于阈值时提醒。
- 按需刷新，并使用本地缓存减少对网关的重复请求。

## 安装

需要 DSH Web、Node.js 22 或更高版本，以及已在 DSH 中配置的 New API 网关模型路由。已验证 DSH 0.3.0-rc.1；未来版本未必逐一验证，预发布版本仍受 SemVer 匹配规则限制。

```sh
dsh plugin --profile web add "github:lzd-loostone/dsh-newapi-wallet#v0.5.1"
```

安装后重启 DSH，再打开 Web 界面。建议使用版本 tag 或 commit 固定安装版本。

卸载：

```sh
dsh plugin --profile web remove @loostone/dsh-newapi-wallet
```

卸载后同样需要重启 DSH。卸载不会自动清除本地缓存和账号配置，清理方式见下文。

## 配置

1. 在 New API 网页的 **个人设置 → 访问令牌** 中生成访问令牌。注意：这不是 `sk-` 开头的模型调用密钥。
2. 在 DSH 侧栏打开 **插件**，选择本插件。
3. 添加账号，填写名称和访问令牌并保存；可重复添加，最多 8 个账号。
4. 按需调整余额提醒阈值，默认值为 5 元。配置保存后即时生效，无需重启。

网关地址来自 DSH 的模型路由配置，插件读取当前默认路由所在的 New API 网关。同一网关的多个账号会汇总展示；单个账号读取失败不影响其他账号。

**凭据安全：**令牌输入框只写不回显；已有账号的令牌留空表示不修改。令牌保存在当前 profile 的 `cordis.patch.yml` 中，可能以明文形式存储，请按密码保护，不要提交到仓库或发给他人。卸载后可在配置中删除相应条目。

## 使用说明

点击侧边栏底部的钱包入口打开面板。点击「今日按模型」或「今日按令牌」中的一行，可筛选右侧用量和调用明细；再次点击或使用筛选提示条可取消筛选。余额卡悬停可查看各账号明细。

金额以网关账本为准；历史数据的覆盖范围取决于网关保留的记录。当天账本最多读取 20,000 条，超出时面板会标明统计条数。插件只统计网关记录的调用，展示结果不作为对账凭证。

## 本地缓存

插件默认将账本及历史数据缓存到 `~/.dsh/newapi-wallet-cache/wallet.db`。缓存使用 Node.js 内置 SQLite；不可用时退回内存缓存。卸载后如需清除缓存，可删除 `~/.dsh/newapi-wallet-cache` 目录。

## 常见问题

- **找不到 New API 站点**：检查 DSH 模型路由是否配置了网关地址，以及该站点的 `/api/status` 是否可访问。面板会列出探测失败的原因。
- **没有消费数据或金额不一致**：确认访问令牌属于正确的网关账号，并检查网关是否保留了相应账本记录、面板是否提示数据截断。
- **面板提示 `forbidden`**：插件的只读路由仅接受本机请求；远程访问场景不受支持。
- **令牌保存后没有回显**：这是凭据保护设计；修改已有账号的其他信息时，令牌留空即可保留原值。

## 开发

构建需要项目开发依赖，以及单独安装到 `.build-deps` 的 esbuild：

```sh
npm install
npm i --no-save --prefix .build-deps esbuild
npm run build
npm run test:unit
```

离线单元测试不需要网关。全链路测试需要真实网关地址与访问令牌：

```sh
DSH_TEST_TOKEN="你的访问令牌" DSH_TEST_ORIGIN="https://你的网关地址" node test/harness.mjs
```

## 许可

本项目采用 [MIT License](LICENSE)，派生自 MuAllen 的 `dsh-gateway-wallet`；版权及派生说明见 [NOTICES.txt](NOTICES.txt)。本项目与 DeepSeek、New API 及各网关服务无隶属或背书关系。
