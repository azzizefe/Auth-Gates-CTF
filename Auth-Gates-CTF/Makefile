install:
	npm install
	cd src/panel && npm install
	cd src/playground && npm install

dev:
	bash scripts/dev.sh

build:
	bash scripts/build.sh

test:
	bash scripts/test-all.sh

clean:
	cargo clean
	rm -rf target
	rm -rf node_modules src/panel/node_modules src/playground/node_modules src/report-engine/node_modules
	rm -rf reports/output/*
