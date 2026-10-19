from logging.config import fileConfig
from flask import current_app
from alembic import context

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

migrate_ext = current_app.extensions['migrate']
db = migrate_ext.db
target_metadata = db.metadata


def get_engine_url():
    return str(db.engine.url).replace('%', '%%')


def run_migrations_offline():
    context.configure(
        url=get_engine_url(), target_metadata=target_metadata,
        literal_binds=True, compare_type=True,
        render_as_batch=db.engine.name == 'sqlite',
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online():
    connectable = db.engine
    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata,
            compare_type=True, render_as_batch=connection.dialect.name == 'sqlite',
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
